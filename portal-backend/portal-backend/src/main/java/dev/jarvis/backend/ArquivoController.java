package dev.jarvis.backend;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;

/**
 * Serve imagens e vídeos da pasta de um modo, para o chat mostrar
 * os arquivos que o agente cita nas respostas (ex: folha_contato.jpg).
 */
@RestController
@RequestMapping("/api/arquivos")
public class ArquivoController {

    private static final Set<String> EXTENSOES = Set.of(".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm");

    private final JarvisConfig config;

    public ArquivoController(JarvisConfig config) {
        this.config = config;
    }

    @GetMapping
    public ResponseEntity<Resource> arquivo(@RequestParam String modo, @RequestParam String caminho) {
        Path base = config.pasta(modo).toPath().toAbsolutePath().normalize();

        // aceita "projetos/x.jpg", "C:\...\x.jpg" e "file:///C:/.../x.jpg"
        String limpo = caminho.replaceFirst("^file:/+", "");
        Path informado = Path.of(limpo);
        Path arquivo = (informado.isAbsolute() ? informado : base.resolve(informado)).normalize();

        // só dentro da pasta do modo, e só imagem ou vídeo (nunca .env, código etc.)
        String nome = arquivo.getFileName().toString().toLowerCase();
        boolean extensaoValida = EXTENSOES.stream().anyMatch(nome::endsWith);
        if (!arquivo.startsWith(base) || !extensaoValida || !Files.isRegularFile(arquivo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        MediaType tipo = MediaTypeFactory.getMediaType(nome).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noCache()) // a prévia é regerada com o mesmo nome
                .contentType(tipo)
                .body(new FileSystemResource(arquivo));
    }
}