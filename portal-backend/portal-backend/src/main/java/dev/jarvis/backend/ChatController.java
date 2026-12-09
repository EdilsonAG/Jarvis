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
    private final File pastaProjeto;

    public ChatController(@Value("${claude.cli}") String cli,
                          @Value("${claude.pasta-projeto}") String pastaProjeto) {
        this.cli = cli;
        this.pastaProjeto = new File(pastaProjeto);
    }

    public record Pergunta(String mensagem, String sessaoId) {}

    @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chat(@RequestBody Pergunta pergunta) {
        SseEmitter emitter = new SseEmitter(0L); // sem timeout

        Thread.startVirtualThread(() -> {
            try {

                // aqui estou montando o comando
                List<String> comando = new ArrayList<>(List.of(
                        cli, "-p", "--output-format", "stream-json", "--verbose"));
                if (pergunta.sessaoId() != null && !pergunta.sessaoId().isBlank()) {
                    comando.addAll(List.of("--resume", pergunta.sessaoId()));
                }

                // aqui vou executar o comando, mesma coisa se fosse
                // claude.exe -p --output-format stream-json --verbose 
                // o directory mesma coisa que fosse cd C:\Users\Edilson\Documents\Jarvis     ← isso é o .directory(...)
                // "quais servidores estão online?" | claude.exe -p --output-format stream-json --verbose --resume 3ef0dc37-...
                Process processo = new ProcessBuilder(comando)
                        .directory(pastaProjeto)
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
                        if (!linha.isBlank()) emitter.send(linha);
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