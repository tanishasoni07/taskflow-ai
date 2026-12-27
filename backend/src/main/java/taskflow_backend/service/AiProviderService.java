package taskflow_backend.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
public class AiProviderService {

    private final String apiKey;
    private final String model;
    private final String provider;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public AiProviderService(
            @Value("${AI_API_KEY:}") String apiKey,
            @Value("${AI_MODEL:gpt-4o-mini}") String model,
            @Value("${AI_PROVIDER:openai}") String provider,
            ObjectMapper objectMapper) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gpt-4o-mini" : model.trim();
        this.provider = (provider == null || provider.isBlank()) ? "openai" : provider.trim().toLowerCase();
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isEmpty();
    }

    public String getProvider() {
        return provider;
    }

    public String getModel() {
        return model;
    }

    public String generateCompletion(List<Map<String, String>> messages) throws Exception {
        if (!isConfigured()) {
            throw new IllegalStateException("AI_API_KEY is not configured on the backend.");
        }

        String endpoint = switch (provider) {
            case "groq" -> "https://api.groq.com/openai/v1/chat/completions";
            case "openrouter" -> "https://openrouter.ai/api/v1/chat/completions";
            default -> "https://api.openai.com/v1/chat/completions";
        };

        Map<String, Object> body = Map.of(
                "model", model,
                "messages", messages,
                "temperature", 0.4,
                "max_tokens", 800
        );

        String jsonBody = objectMapper.writeValueAsString(body);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(45))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new RuntimeException("AI provider returned HTTP " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode content = root.path("choices").path(0).path("message").path("content");
        if (content.isMissingNode() || content.asText().isBlank()) {
            throw new RuntimeException("AI provider returned an empty response.");
        }
        return content.asText();
    }
}
