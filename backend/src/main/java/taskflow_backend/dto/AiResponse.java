package taskflow_backend.dto;

import java.util.Map;

public class AiResponse {
    private Long conversationId;
    private String reply;
    private boolean providerConfigured;
    private boolean requiresConfirmation;
    private Map<String, Object> proposedAction;

    public AiResponse(Long conversationId, String reply, boolean providerConfigured,
                      boolean requiresConfirmation, Map<String, Object> proposedAction) {
        this.conversationId = conversationId;
        this.reply = reply;
        this.providerConfigured = providerConfigured;
        this.requiresConfirmation = requiresConfirmation;
        this.proposedAction = proposedAction;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public String getReply() {
        return reply;
    }

    public boolean isProviderConfigured() {
        return providerConfigured;
    }

    public boolean isRequiresConfirmation() {
        return requiresConfirmation;
    }

    public Map<String, Object> getProposedAction() {
        return proposedAction;
    }
}
