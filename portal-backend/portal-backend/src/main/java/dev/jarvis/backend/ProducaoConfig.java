package dev.jarvis.backend;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@ConfigurationProperties(prefix = "producao")
public record ProducaoConfig(Map<String, Projeto> projetos) {

    // videos: pasta com os vídeos prontos; fila: pasta "orquestracao" (opcional)
    public record Projeto(String videos, String fila) {}

    public ProducaoConfig {
        if (projetos == null) projetos = Map.of();
    }

    public Projeto projeto(String nome) {
        Projeto projeto = projetos.get(nome);
        if (projeto == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Projeto não encontrado: " + nome);
        return projeto;
    }
}