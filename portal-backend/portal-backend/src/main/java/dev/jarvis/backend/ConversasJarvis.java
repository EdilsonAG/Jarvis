package dev.jarvis.backend;

import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

import static java.nio.charset.StandardCharsets.UTF_8;
import static java.nio.file.StandardOpenOption.APPEND;
import static java.nio.file.StandardOpenOption.CREATE;

/**
 * Histórico das conversas dos modos que usam o Antigravity.
 * Cada conversa é um arquivo .jsonl com uma mensagem por linha.
 */
@Component
public class ConversasJarvis {

    private final ObjectMapper json;
    private final Path raiz = Path.of(System.getProperty("user.home"), ".jarvis", "conversas");

    public ConversasJarvis(ObjectMapper json) {
        this.json = json;
    }

    public void salvar(String modo, String sessaoId, String pergunta, String resposta) {
        if (sessaoId == null || !sessaoId.matches("[a-zA-Z0-9-]+")) return;
        try {
            Path arquivo = raiz.resolve(modo).resolve(sessaoId + ".jsonl");
            Files.createDirectories(arquivo.getParent());
            String linhas = json.writeValueAsString(new HistoricoController.Mensagem("user", pergunta)) + "\n"
                    + json.writeValueAsString(new HistoricoController.Mensagem("assistant", resposta)) + "\n";
            Files.writeString(arquivo, linhas, UTF_8, CREATE, APPEND);
        } catch (IOException e) {
            System.err.println("Não consegui salvar o histórico: " + e.getMessage());
        }
    }

    public List<HistoricoController.Sessao> listar(String modo) throws IOException {
        Path pasta = raiz.resolve(modo);
        if (!Files.isDirectory(pasta)) return List.of();

        try (Stream<Path> arquivos = Files.list(pasta)) {
            return arquivos
                    .filter(a -> a.toString().endsWith(".jsonl"))
                    .map(this::resumo)
                    .sorted(Comparator.comparing(HistoricoController.Sessao::atualizadaEm).reversed())
                    .toList();
        }
    }

    public List<HistoricoController.Mensagem> mensagens(String modo, String id) throws IOException {
        Path arquivo = raiz.resolve(modo).resolve(id + ".jsonl");
        if (!Files.exists(arquivo)) return List.of();
        return Files.readAllLines(arquivo, UTF_8).stream()
                .filter(l -> !l.isBlank())
                .map(l -> json.readValue(l, HistoricoController.Mensagem.class))
                .toList();
    }

    private HistoricoController.Sessao resumo(Path arquivo) {
        String id = arquivo.getFileName().toString().replace(".jsonl", "");
        try {
            String primeira = Files.readAllLines(arquivo, UTF_8).getFirst();
            String titulo = json.readValue(primeira, HistoricoController.Mensagem.class).texto().strip();
            if (titulo.length() > 60) titulo = titulo.substring(0, 57) + "...";
            return new HistoricoController.Sessao(id, titulo, Files.getLastModifiedTime(arquivo).toInstant());
        } catch (Exception e) {
            return new HistoricoController.Sessao(id, id, java.time.Instant.EPOCH);
        }
    }
}