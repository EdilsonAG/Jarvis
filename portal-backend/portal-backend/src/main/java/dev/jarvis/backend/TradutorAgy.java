package dev.jarvis.backend;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Converte os eventos do Antigravity (agy) para o formato do Claude Code,
 * que o frontend já sabe mostrar.
 */
class TradutorAgy {

    private final ObjectMapper json;
    private final Map<Integer, StringBuilder> textos = new HashMap<>(); // texto de cada etapa, chegando em pedaços
    private final StringBuilder resposta = new StringBuilder();         // texto completo, para o histórico
    private String sessaoId;

    TradutorAgy(ObjectMapper json) {
        this.json = json;
    }

    String sessaoId() {
        return sessaoId;
    }

    String resposta() {
        return resposta.toString().strip();
    }

    /** Devolve o evento no formato do Claude, ou null se não há nada para mostrar. */
    String traduzir(String linha) {
        JsonNode evento;
        try {
            evento = json.readTree(linha);
        } catch (Exception e) {
            return null; // linhas que não são JSON (avisos do agy) são ignoradas
        }

        switch (evento.path("event").asText()) {
            case "init" -> {
                sessaoId = evento.path("conversation_id").asText();
                return json.writeValueAsString(Map.of(
                        "type", "system", "subtype", "init",
                        "session_id", sessaoId));
            }
            case "step_update" -> {
                JsonNode etapa = evento.path("step_update");
                int indice = etapa.path("step_index").asInt();
                textos.computeIfAbsent(indice, i -> new StringBuilder())
                        .append(etapa.path("text_delta").asText(""));

                String estado = etapa.path("state").asText();
                if (!estado.equals("DONE") && !estado.equals("ERROR")) return null; // espera a etapa terminar

                String tipo = etapa.path("step_type").asText();
                String texto = textos.remove(indice).toString().strip();

                if (tipo.equals("user_input")) return null;
                if (tipo.equals("agent_response")) {
                    if (texto.isBlank()) return null;
                    if (!resposta.isEmpty()) resposta.append("\n\n");
                    resposta.append(texto);
                    return assistente(Map.of("type", "text", "text", texto));
                }

                // uso de ferramenta: mostra o nome e, se for comando, o próprio comando
                String ferramenta = etapa.path("tool_name").asText(tipo);
                String comando = etapa.path("tool_info").path("parameters").path("CommandLine").asText("");
                String nome = comando.isBlank() ? ferramenta : ferramenta + ": " + resumir(comando);
                if (estado.equals("ERROR")) nome = "⛔ bloqueado: " + nome;
                return assistente(Map.of("type", "tool_use", "name", nome));
            }
            case "result" -> {
                JsonNode resultado = evento.path("result");
                String textoFinal = resultado.path("response").asText("");
                // quando tudo foi negado, o agy termina sem resposta: avisa no chat
                if (textoFinal.isBlank() && !resultado.path("denied_actions").isEmpty()) {
                    return json.writeValueAsString(Map.of(
                            "type", "result", "is_error", true,
                            "result", "Ação bloqueada pelas permissões do Jarvis."));
                }
                return json.writeValueAsString(Map.of(
                        "type", "result",
                        "is_error", !"SUCCESS".equals(resultado.path("status").asText()),
                        "result", textoFinal));
            }
            default -> {
                return null;
            }
        }
    }

    private String assistente(Map<String, String> bloco) {
        return json.writeValueAsString(Map.of("type", "assistant", "message", Map.of("content", List.of(bloco))));
    }

    // comandos longos ficam ilegíveis no chat
    private String resumir(String texto) {
        String linha = texto.strip().replaceAll("\\s+", " ");
        return linha.length() <= 80 ? linha : linha.substring(0, 77) + "...";
    }
}