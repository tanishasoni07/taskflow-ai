package taskflow_backend.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.Map;

public class AiConfirmRequest {
    private Long conversationId;

    @NotBlank(message = "Action type is required")
    private String action;

    private Map<String, Object> payload;

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long conversationId) {
        this.conversationId = conversationId;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public Map<String, Object> getPayload() {
        return payload;
    }

    public void setPayload(Map<String, Object> payload) {
        this.payload = payload;
    }
}
