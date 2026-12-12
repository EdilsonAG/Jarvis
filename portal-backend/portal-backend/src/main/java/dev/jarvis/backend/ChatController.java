package dev.jarvis.backend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.File;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

import static java.nio.charset.StandardCharsets.UTF_8;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final String cli;
    private final File pastaMonitor;
    private final File pastaForja;

    private final File pastaPortal;

    public ChatController(@Value("${claude.cli}") String cli,
            @Value("${claude.pasta-projeto}") String pastaMonitor,
            @Value("${claude.pasta-forja}") String pastaForja,
            @Value("${claude.pasta-portal}") String pastaPortal) {
        this.cli = cli;
        this.pastaMonitor = new File(pastaMonitor);
        this.pastaForja = new File(pastaForja);
        this.pastaPortal = new File(pastaPortal);
    }

    public record Pergunta(String mensagem, String sessaoId, String modo) {
    }

    @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chat(@RequestBody Pergunta pergunta) {
        SseEmitter emitter = new SseEmitter(0L); // sem timeout

        Thread.startVirtualThread(() -> {
            try {

                // a pasta define o modo: cada uma tem seu CLAUDE.md, settings.json e .mcp.json
                File pasta = switch (pergunta.modo() == null ? "" : pergunta.modo()) {
                    case "forja" -> pastaForja;
                    case "portal" -> pastaPortal;
                    default -> pastaMonitor;
                };

                // aqui estou montando o comando
                List<String> comando = new ArrayList<>(List.of(
                        cli, "-p", "--output-format", "stream-json", "--verbose",
                        "--permission-mode", "default",
                        "--settings", ".claude/settings.json",
                        "--strict-mcp-config", "--mcp-config", ".mcp.json"));
                if (pergunta.sessaoId() != null && !pergunta.sessaoId().isBlank()) {
                    comando.addAll(List.of("--resume", pergunta.sessaoId()));
                }

                // aqui vou executar o comando, mesma coisa se fosse
                // claude.exe -p --output-format stream-json --verbose
                // o directory mesma coisa que fosse cd C:\Users\Edilson\Documents\Jarvis ← isso
                // é o .directory(...)
                // "quais servidores estão online?" | claude.exe -p --output-format stream-json
                // --verbose --resume 3ef0dc37-...
                Process processo = new ProcessBuilder(comando)
                        .directory(pasta)
                        .redirectError(ProcessBuilder.Redirect.INHERIT) // erros aparecem no console do backend
                        .start();

                // pergunta via stdin: evita problema com aspas e textos longos
                try (OutputStream entrada = processo.getOutputStream()) {
                    entrada.write(pergunta.mensagem().getBytes(UTF_8));
                }

                // cada linha é um evento JSON do Claude Code: repassa direto para o front
                try (var leitor = processo.inputReader(UTF_8)) {
                    String linha;
                    while ((linha = leitor.readLine()) != null) {
                        if (!linha.isBlank())
                            emitter.send(linha);
                    }
                }

                processo.waitFor();
                emitter.complete();
            } catch (Exception e) {
                emitter.completeWithError(e);
            }
        });

        return emitter;
    }
}