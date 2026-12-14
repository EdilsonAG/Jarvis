package dev.jarvis.backend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import static java.nio.charset.StandardCharsets.UTF_8;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final String claudeCli;
    private final String agyCli;
    private final JarvisConfig config;
    private final ObjectMapper json;
    private final ConversasJarvis conversas;

    public ChatController(@Value("${claude.cli}") String claudeCli,
                          @Value("${agy.cli}") String agyCli,
                          JarvisConfig config,
                          ObjectMapper json,
                          ConversasJarvis conversas) {
        this.claudeCli = claudeCli;
        this.agyCli = agyCli;
        this.config = config;
        this.json = json;
        this.conversas = conversas;
    }

    public record Pergunta(String mensagem, String sessaoId, String modo) {}

    @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chat(@RequestBody Pergunta pergunta) {
        JarvisConfig.Modo modo = config.modo(pergunta.modo()); // modo inválido → 400 antes de começar
        SseEmitter emitter = new SseEmitter(0L);

        Thread.startVirtualThread(() -> {
            Process agente = null;
            try {
                agente = new ProcessBuilder(comando(modo, pergunta))
                        .directory(modo.diretorio())
                        .start();

                // aba fechada ou recarregada → encerra o agente
                Process processo = agente;
                emitter.onError(e -> processo.destroy());
                emitter.onCompletion(processo::destroy);

                CompletableFuture<String> erros = CompletableFuture.supplyAsync(() -> lerTudo(processo.getErrorStream()));

                // Claude recebe a pergunta pelo stdin; o agy recebe no próprio comando
                try (OutputStream entrada = agente.getOutputStream()) {
                    if (!modo.antigravity()) entrada.write(pergunta.mensagem().getBytes(UTF_8));
                }

                TradutorAgy tradutor = modo.antigravity() ? new TradutorAgy(json) : null;
                boolean teveResultado = false;

                try (var leitor = agente.inputReader(UTF_8)) {
                    String linha;
                    while ((linha = leitor.readLine()) != null) {
                        if (linha.isBlank()) continue;
                        String evento = tradutor == null ? linha : tradutor.traduzir(linha);
                        if (evento == null) continue;
                        if (evento.contains("\"type\":\"result\"")) teveResultado = true;
                        emitter.send(evento);
                    }
                }

                int codigo = agente.waitFor();

                // conversas do Antigravity: o Jarvis guarda o próprio histórico
                if (tradutor != null && !tradutor.resposta().isBlank()) {
                    conversas.salvar(pergunta.modo(), tradutor.sessaoId(), pergunta.mensagem(), tradutor.resposta());
                }

                // se o agente falhou sem mandar resultado, manda o erro para o chat
                if (codigo != 0 && !teveResultado) {
                    String erro = erros.get().strip();
                    System.err.println(erro);
                    String mensagem = erro.isBlank() ? "O agente terminou com erro (código " + codigo + ")." : erro;
                    emitter.send(json.writeValueAsString(Map.of("type", "result", "is_error", true, "result", mensagem)));
                }

                emitter.complete();
            } catch (Exception e) {
                if (agente != null) agente.destroy();
                emitter.completeWithError(e);
            }
        });

        return emitter;
    }

    private List<String> comando(JarvisConfig.Modo modo, Pergunta pergunta) {
        boolean continuar = pergunta.sessaoId() != null && !pergunta.sessaoId().isBlank();
        List<String> comando = new ArrayList<>();

        if (modo.antigravity()) {
            comando.addAll(List.of(agyCli, "-p", pergunta.mensagem(), "--output-format", "stream-json",
                    "--mode", "accept-edits",
                    "--disable-slash-commands",
                    "--settings", ".agent/jarvis-permissoes.json"));
            if (continuar) comando.addAll(List.of("--conversation", pergunta.sessaoId()));
        } else {
            comando.addAll(List.of(claudeCli, "-p", "--output-format", "stream-json", "--verbose",
                    "--permission-mode", "default",
                    "--settings", ".claude/settings.json",
                    "--strict-mcp-config", "--mcp-config", ".mcp.json"));
            if (continuar) comando.addAll(List.of("--resume", pergunta.sessaoId()));
        }
        return comando;
    }

    private static String lerTudo(InputStream stream) {
        try (stream) {
            return new String(stream.readAllBytes(), UTF_8);
        } catch (Exception e) {
            return "";
        }
    }
}