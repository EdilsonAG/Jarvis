package dev.jarvis.backend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Lê as conversas que o Claude Code salva em:
 *   ~/.claude/projects/<pasta-do-modo-codificada>/<id-da-sessao>.jsonl
 * Cada linha do arquivo é um evento JSON (pergunta, resposta, uso de ferramenta...).
 */
@RestController
@RequestMapping("/api/sessoes")
public class HistoricoController {

    private final Map<String, File> pastas;
    private final ObjectMapper json;

    public HistoricoController(@Value("${claude.pasta-projeto}") String monitor,
                               @Value("${claude.pasta-forja}") String forja,
                               @Value("${claude.pasta-portal}") String portal,
                               ObjectMapper json) {
        this.pastas = Map.of(
                "monitor", new File(monitor),
                "forja", new File(forja),
                "portal", new File(portal));
        this.json = json;
    }

    public record Sessao(String id, String titulo, Instant atualizadaEm) {}

    public record Mensagem(String papel, String texto) {}

    @GetMapping
    public List<Sessao> listar(@RequestParam String modo) throws IOException {
        Path pasta = pastaDasSessoes(modo);
        if (!Files.isDirectory(pasta)) return List.of();

        try (Stream<Path> arquivos = Files.list(pasta)) {
            return arquivos
                    .filter(a -> a.toString().endsWith(".jsonl"))
                    .map(this::resumo)
                    .filter(s -> s.titulo() != null) // ignora sessões sem pergunta
                    .sorted(Comparator.comparing(Sessao::atualizadaEm).reversed())
                    .toList();
        }
    }

    @GetMapping("/{id}")
    public List<Mensagem> mensagens(@PathVariable String id, @RequestParam String modo) throws IOException {
        // só aceita ids no formato esperado: impede ler arquivos fora da pasta
        if (!id.matches("[a-zA-Z0-9-]+")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);

        Path arquivo = pastaDasSessoes(modo).resolve(id + ".jsonl");
        if (!Files.exists(arquivo)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);

        List<Mensagem> mensagens = new ArrayList<>();
        for (String linha : Files.readAllLines(arquivo)) {
            JsonNode item = lerLinha(linha);
            if (item == null || item.path("isSidechain").asBoolean() || item.path("isMeta").asBoolean()) continue;

            String tipo = item.path("type").asText();
            if (!tipo.equals("user") && !tipo.equals("assistant")) continue;

            String texto = limpar(textoDe(item.path("message").path("content")));
            if (texto.isBlank()) continue;

            // uma resposta do Claude pode vir em várias linhas: junta na mesma mensagem
            if (tipo.equals("assistant") && !mensagens.isEmpty() && mensagens.getLast().papel().equals("assistant")) {
                Mensagem ultima = mensagens.removeLast();
                mensagens.add(new Mensagem("assistant", ultima.texto() + "\n\n" + texto));
            } else {
                mensagens.add(new Mensagem(tipo, texto));
            }
        }
        return mensagens;
    }

    // O Claude Code troca tudo que não é letra/número por "-":
    // C:\Users\Edilson\Documents\Jarvis -> C--Users-Edilson-Documents-Jarvis
    private Path pastaDasSessoes(String modo) {
        File pasta = pastas.get(modo);
        if (pasta == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Modo inválido");
        String nome = pasta.getAbsolutePath().replaceAll("[^a-zA-Z0-9]", "-");
        return Path.of(System.getProperty("user.home"), ".claude", "projects", nome);
    }

    private Sessao resumo(Path arquivo) {
        String id = arquivo.getFileName().toString().replace(".jsonl", "");
        try (Stream<String> linhas = Files.lines(arquivo)) {
            String titulo = linhas
                    .map(this::lerLinha)
                    .filter(i -> i != null && i.path("type").asText().equals("user")
                            && !i.path("isMeta").asBoolean() && !i.path("isSidechain").asBoolean())
                    .map(i -> limpar(textoDe(i.path("message").path("content"))))
                    .filter(t -> !t.isBlank())
                    .findFirst()
                    .map(t -> t.length() <= 60 ? t : t.substring(0, 57) + "...")
                    .orElse(null);
            return new Sessao(id, titulo, Files.getLastModifiedTime(arquivo).toInstant());
        } catch (Exception e) {
            return new Sessao(id, null, Instant.EPOCH);
        }
    }

    // "content" pode ser texto simples ou uma lista de blocos: pega só os blocos de texto
    private String textoDe(JsonNode conteudo) {
        if (!conteudo.isArray()) return conteudo.asText();
        StringBuilder texto = new StringBuilder();
        for (JsonNode bloco : conteudo) {
            if (bloco.path("type").asText().equals("text")) {
                if (!texto.isEmpty()) texto.append("\n\n");
                texto.append(bloco.path("text").asText());
            }
        }
        return texto.toString();
    }

    // remove textos internos que o Claude Code coloca junto da pergunta
    private String limpar(String texto) {
        String limpo = texto.replaceAll("(?s)<system-reminder>.*?</system-reminder>", "").strip();
        if (limpo.startsWith("<command-") || limpo.startsWith("<local-command") || limpo.startsWith("Caveat:")) {
            return "";
        }
        return limpo.replaceAll("\\s+", " ").equals(limpo) ? limpo : limpo;
    }

    private JsonNode lerLinha(String linha) {
        try {
            return json.readTree(linha);
        } catch (Exception e) {
            return null;
        }
    }
}