package dev.jarvis.backend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.databind.ObjectMapper;

import java.io.File;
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

    private final String cli;
    private final File pastaMonitor;
    private final File pastaForja;
    private final File pastaPortal;
    private final ObjectMapper json;

    public ChatController(@Value("${claude.cli}") String cli,
                          @Value("${claude.pasta-projeto}") String pastaMonitor,
                          @Value("${claude.pasta-forja}") String pastaForja,
                          @Value("${claude.pasta-portal}") String pastaPortal,
                          ObjectMapper json) {
        this.cli = cli;
        this.pastaMonitor = new File(pastaMonitor);
        this.pastaForja = new File(pastaForja);
        this.pastaPortal = new File(pastaPortal);
        this.json = json;
    }

    public record Pergunta(String mensagem, String sessaoId, String modo) {}

    @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chat(@RequestBody Pergunta pergunta) {
        SseEmitter emitter = new SseEmitter(0L); // sem timeout

        Thread.startVirtualThread(() -> {
            Process processo = null;
            try {
                // a pasta define o modo: cada uma tem seu CLAUDE.md, settings.json e .mcp.json
                File pasta = switch (pergunta.modo() == null ? "" : pergunta.modo()) {
                    case "forja" -> pastaForja;
                    case "portal" -> pastaPortal;
                    default -> pastaMonitor;
                };

                List<String> comando = new ArrayList<>(List.of(
                        cli, "-p", "--output-format", "stream-json", "--verbose",
                        "--permission-mode", "default",
                        "--settings", ".claude/settings.json",
                        "--strict-mcp-config", "--mcp-config", ".mcp.json"));
                if (pergunta.sessaoId() != null && !pergunta.sessaoId().isBlank()) {
                    comando.addAll(List.of("--resume", pergunta.sessaoId()));
                }

                // equivale a: cd <pasta> && "<pergunta>" | claude.exe -p ... [--resume <sessaoId>]
                processo = new ProcessBuilder(comando).directory(pasta).start();

                // se a aba fechar ou recarregar, encerra o claude para ele não ficar órfão
                Process claude = processo;
                emitter.onError(erro -> claude.destroy());
                emitter.onCompletion(claude::destroy);

                // lê os erros em paralelo, senão o processo pode travar com o buffer cheio
                CompletableFuture<String> erros = CompletableFuture.supplyAsync(() -> lerTudo(claude.getErrorStream()));

                // pergunta via stdin: evita problema com aspas e textos longos
                try (OutputStream entrada = processo.getOutputStream()) {
                    entrada.write(pergunta.mensagem().getBytes(UTF_8));
                }

                // cada linha é um evento JSON do Claude Code: repassa direto para o front
                boolean teveResultado = false;
                try (var leitor = processo.inputReader(UTF_8)) {
                    String linha;
                    while ((linha = leitor.readLine()) != null) {
                        if (linha.isBlank()) continue;
                        if (linha.contains("\"type\":\"result\"")) teveResultado = true;
                        emitter.send(linha);
                    }
                }

                // se o claude falhou sem mandar resultado, manda o erro para o chat
                int codigo = processo.waitFor();
                if (codigo != 0 && !teveResultado) {
                    String erro = erros.get().strip();
                    System.err.println(erro);
                    String mensagem = erro.isBlank() ? "O Claude terminou com erro (código " + codigo + ")." : erro;
                    emitter.send(json.writeValueAsString(Map.of("type", "result", "is_error", true, "result", mensagem)));
                }

                emitter.complete();
            } catch (Exception e) {
                if (processo != null) processo.destroy();
                emitter.completeWithError(e);
            }
        });

        return emitter;
    }

    private static String lerTudo(InputStream stream) {
        try (stream) {
            return new String(stream.readAllBytes(), UTF_8);
        } catch (Exception e) {
            return "";
        }
    }
}