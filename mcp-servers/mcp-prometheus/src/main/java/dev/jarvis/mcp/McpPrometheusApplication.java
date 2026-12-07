package dev.jarvis.mcp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.ai.tool.method.MethodToolCallbackProvider;
import org.springframework.context.annotation.Bean;
@SpringBootApplication
public class McpPrometheusApplication {

    public static void main(String[] args) {
        SpringApplication.run(McpPrometheusApplication.class, args);
    }

    @Bean
    ToolCallbackProvider tools(PrometheusTools prometheusTools) {
        return MethodToolCallbackProvider.builder().toolObjects(prometheusTools).build();
    }
}