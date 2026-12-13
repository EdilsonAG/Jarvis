package dev.jarvis.backend;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class ModosController {

    private final JarvisConfig config;

    public ModosController(JarvisConfig config) {
        this.config = config;
    }

    @GetMapping("/api/modos")
    public List<String> listar() {
        return List.copyOf(config.modos().keySet());
    }
}