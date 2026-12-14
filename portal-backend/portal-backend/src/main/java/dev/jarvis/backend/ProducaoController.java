package dev.jarvis.backend;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/producao")
public class ProducaoController {

    private static final Set<String> EXTENSOES = Set.of(".mp4", ".webm", ".mov");
    private static final List<String> ETAPAS = List.of("pedidos", "em_andamento", "concluidos");

    private final ProducaoConfig config;

    public ProducaoController(ProducaoConfig config) {
        this.config = config;
    }

    public record Video(String caminho, String nome, long tamanho, Instant criadoEm) {}

    public record Pedido(String arquivo, String etapa, Instant atualizadoEm) {}

    public record Projeto(String nome, List<Video> videos, List<Pedido> fila) {}

    @GetMapping
    public List<Projeto> listar() throws IOException {
        List<Projeto> projetos = new ArrayList<>();
        for (var entrada : config.projetos().entrySet()) {
            ProducaoConfig.Projeto projeto = entrada.getValue();
            projetos.add(new Projeto(entrada.getKey(), videos(projeto), fila(projeto)));
        }
        return projetos;
    }

    // Serve o vídeo para o player. O Spring já trata o "Range", então dá para avançar o vídeo.
    @GetMapping("/{projeto}/video")
    public ResponseEntity<Resource> video(@PathVariable String projeto, @RequestParam String caminho) {
        Path base = pastaDeVideos(config.projeto(projeto));
        Path arquivo = base.resolve(caminho).normalize();

        // impede sair da pasta (ex: caminho=../../.env) e servir arquivos que não são vídeo
        if (!arquivo.startsWith(base) || !ehVideo(arquivo) || !Files.isRegularFile(arquivo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        MediaType tipo = MediaTypeFactory.getMediaType(arquivo.toString()).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok().contentType(tipo).body(new FileSystemResource(arquivo));
    }

    private List<Video> videos(ProducaoConfig.Projeto projeto) throws IOException {
        Path base = pastaDeVideos(projeto);
        if (!Files.isDirectory(base)) return List.of();

        try (Stream<Path> arquivos = Files.walk(base, 5)) {
            return arquivos
                    .filter(a -> Files.isRegularFile(a) && ehVideo(a))
                    .map(a -> new Video(
                            base.relativize(a).toString().replace('\\', '/'),
                            a.getFileName().toString(),
                            tamanho(a),
                            modificadoEm(a)))
                    .sorted(Comparator.comparing(Video::criadoEm).reversed())
                    .limit(50)
                    .toList();
        }
    }

    private List<Pedido> fila(ProducaoConfig.Projeto projeto) throws IOException {
        if (projeto.fila() == null) return List.of();

        List<Pedido> pedidos = new ArrayList<>();
        for (String etapa : ETAPAS) {
            Path pasta = Path.of(projeto.fila(), etapa);
            if (!Files.isDirectory(pasta)) continue;
            try (Stream<Path> arquivos = Files.list(pasta)) {
                arquivos.filter(a -> a.toString().endsWith(".md"))
                        .forEach(a -> pedidos.add(new Pedido(a.getFileName().toString(), etapa, modificadoEm(a))));
            }
        }
        pedidos.sort(Comparator.comparing(Pedido::atualizadoEm).reversed());
        return pedidos;
    }

    private Path pastaDeVideos(ProducaoConfig.Projeto projeto) {
        return Path.of(projeto.videos()).toAbsolutePath().normalize();
    }

    private boolean ehVideo(Path arquivo) {
        String nome = arquivo.getFileName().toString().toLowerCase();
        return EXTENSOES.stream().anyMatch(nome::endsWith);
    }

    private long tamanho(Path arquivo) {
        try {
            return Files.size(arquivo);
        } catch (IOException e) {
            return 0;
        }
    }

    private Instant modificadoEm(Path arquivo) {
        try {
            return Files.getLastModifiedTime(arquivo).toInstant();
        } catch (IOException e) {
            return Instant.EPOCH;
        }
    }
}