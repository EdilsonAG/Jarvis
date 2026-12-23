package dev.jarvis.backend;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;

/**
 * Recebe imagens do chat e salva dentro da pasta do modo,
 * para o agente conseguir abrir com a própria ferramenta de leitura.
 */
@RestController
@RequestMapping("/api/anexos")
public class AnexoController {

    // tipo da imagem → extensão do arquivo salvo
    private static final Map<String, String> TIPOS = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp",
            "image/gif", "gif");

    private final JarvisConfig config;

    public AnexoController(JarvisConfig config) {
        this.config = config;
    }

    public record Anexo(String caminho) {}

    @PostMapping
    public Anexo enviar(@RequestParam String modo, @RequestParam MultipartFile arquivo) throws IOException {
        String extensao = TIPOS.get(arquivo.getContentType());
        if (extensao == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem PNG, JPG, WEBP ou GIF.");
        }

        // nome aleatório: o nome original do arquivo nunca é usado no caminho
        String nome = UUID.randomUUID() + "." + extensao;
        Path pasta = config.pasta(modo).toPath().resolve(".jarvis").resolve("anexos");
        Files.createDirectories(pasta);
        arquivo.transferTo(pasta.resolve(nome));

        // caminho completo: com o relativo, o agente completava com a raiz do repositório e a leitura era bloqueada
        return new Anexo(pasta.resolve(nome).toAbsolutePath().toString());
    }
}