package dev.jarvis.mcp;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
@Service
public class PrometheusTools {

    private final RestClient http;

    public PrometheusTools(@Value("${prometheus.url}") String url) {
        this.http = RestClient.create(url);
    }

    @Tool(description = "Executa uma consulta PromQL instantânea. Retorna uma linha por série: labels => valor.")
    public String query(@ToolParam(description = "Expressão PromQL") String promql) {
        JsonNode body = http.get()
            .uri(u -> u.path("/api/v1/query").queryParam("query", "{q}").build(promql))
            .retrieve()
            .body(JsonNode.class);

        if (!"success".equals(body.path("status").asText())) {
            return "Erro: " + body.path("error").asText();
        }
        StringBuilder sb = new StringBuilder();
        for (JsonNode r : body.path("data").path("result")) {
            sb.append(r.path("metric")).append(" => ").append(r.path("value").get(1).asText()).append('\n');
        }
        return sb.isEmpty() ? "Nenhum resultado." : sb.toString();
    }

    @Tool(description = "Lista os servidores monitorados e se estão online (1) ou offline (0).")
    public String listServers() {
        return query("up");
    }

    @Tool(description = "Resumo de uso de CPU, memória e disco (%) de cada servidor.")
    public String serverSummary() {
        return "CPU %:\n" + query("100 - avg by (host) (rate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100")
             + "\nMemória %:\n" + query("100 * (1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)")
             + "\nDisco / %:\n" + query("100 - node_filesystem_avail_bytes{mountpoint=\"/\"} / node_filesystem_size_bytes{mountpoint=\"/\"} * 100");
    }
}