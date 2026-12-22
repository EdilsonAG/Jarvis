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
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

import static java.nio.charset.StandardCharsets.UTF_8;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    // envia um comentário SSE a cada 25 s: a Cloudflare corta conexões paradas por 100 s
    private static final ScheduledExecutorService BATIMENTO = Executors.newSingleThreadScheduledExecutor();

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
        AtomicReference<Process> agenteAtual = new AtomicReference<>();

        // "sinal de vida": uma linha de comentário (":ping"), que o chat ignora
        ScheduledFuture<?> batimento = BATIMENTO.scheduleAtFixedRate(() -> {
            try {
                emitter.send(SseEmitter.event().comment("ping"));
            } catch (Exception ignorado) {
                // conexão já fechada: o encerrar() cancela o batimento
            }
        }, 25, 25, TimeUnit.SECONDS);

        // ao terminar, por qualquer motivo (fim normal, aba fechada, erro): para o batimento e o agente
        Runnable encerrar = () -> {
            batimento.cancel(false);
            Process agente = agenteAtual.get();
            if (agente != null) agente.destroy();
        };
        emitter.onCompletion(encerrar);
        emitter.onTimeout(encerrar);
        emitter.onError(e -> encerrar.run());

        Thread.startVirtualThread(() -> {
            try {
                Process agente = new ProcessBuilder(comando(modo, pergunta))
                        .directory(modo.diretorio())
                        .start();
                agenteAtual.set(agente);

                CompletableFuture<String> erros = CompletableFuture.supplyAsync(() -> lerTudo(agente.getErrorStream()));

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
                encerrar.run();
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