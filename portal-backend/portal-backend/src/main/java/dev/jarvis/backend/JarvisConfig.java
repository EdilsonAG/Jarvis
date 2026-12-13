package dev.jarvis.backend;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.io.File;
import java.util.Map;

@ConfigurationProperties(prefix = "jarvis")
public record JarvisConfig(Map<String, Modo> modos) {

    // agente: "agy" = Antigravity; vazio = Claude
    public record Modo(String pasta, String agente) {
        public File diretorio() {
            return new File(pasta);
        }

        public boolean antigravity() {
            return "agy".equals(agente);
        }
    }

    public JarvisConfig {
        if (modos == null || modos.isEmpty()) {
            throw new IllegalStateException("Configure jarvis.modos.* no application.properties");
        }
    }

    public Modo modo(String nome) {
        Modo modo = modos.get(nome == null || nome.isBlank() ? "monitor" : nome);
        if (modo == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Modo inválido: " + nome);
        return modo;
    }

    public File pasta(String nome) {
        return modo(nome).diretorio();
    }
}