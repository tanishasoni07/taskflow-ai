package taskflow_backend.service;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import taskflow_backend.dto.AiConfirmRequest;
import taskflow_backend.dto.AiRequest;
import taskflow_backend.dto.AiResponse;
import taskflow_backend.model.AiConversation;
import taskflow_backend.model.AiMessage;
import taskflow_backend.model.Project;
import taskflow_backend.model.Task;
import taskflow_backend.repository.AiConversationRepository;
import taskflow_backend.repository.AiMessageRepository;
import taskflow_backend.repository.ProjectRepository;
import taskflow_backend.repository.TaskRepository;

import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class AiService {

    private static final int MAX_REQUESTS_PER_MINUTE = 20;
    private static final Pattern ACTION_PATTERN = Pattern.compile("```json\\s*(\\{.*?\\})\\s*```", Pattern.DOTALL);

    private final AiProviderService providerService;
    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final AiConversationRepository conversationRepository;
    private final AiMessageRepository messageRepository;
    private final ObjectMapper objectMapper;
    private final Map<String, Deque<Long>> rateLimitMap = new ConcurrentHashMap<>();

    public AiService(
            AiProviderService providerService,
            TaskRepository taskRepository,
            ProjectRepository projectRepository,
            AiConversationRepository conversationRepository,
            AiMessageRepository messageRepository,
            ObjectMapper objectMapper) {
        this.providerService = providerService;
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.objectMapper = objectMapper;
    }

    public void checkRateLimit(String clientKey) {
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = rateLimitMap.computeIfAbsent(clientKey, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && now - timestamps.peekFirst() > 60_000) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= MAX_REQUESTS_PER_MINUTE) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Rate limit exceeded. Please wait a moment before sending another message.");
            }
            timestamps.addLast(now);
        }
    }

    @Transactional
    public AiResponse chat(AiRequest request, String clientKey) {
        checkRateLimit(clientKey);

        AiConversation conversation = (request.getConversationId() != null)
                ? conversationRepository.findById(request.getConversationId())
                    .orElseGet(() -> conversationRepository.save(new AiConversation()))
                : conversationRepository.save(new AiConversation());

        messageRepository.save(new AiMessage(conversation, "user", request.getMessage().trim()));

        if (!providerService.isConfigured()) {
            String notice = "TaskFlow Copilot is connected, but live AI generation requires `AI_API_KEY` to be configured on the Spring Boot backend.";
            messageRepository.save(new AiMessage(conversation, "assistant", notice));
            return new AiResponse(conversation.getId(), notice, false, false, null);
        }

        List<Map<String, String>> promptMessages = buildPromptMessages(conversation.getId());

        String aiReply;
        try {
            aiReply = providerService.generateCompletion(promptMessages);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "AI provider error: " + ex.getMessage());
        }

        Map<String, Object> proposedAction = extractProposedAction(aiReply);
        boolean requiresConfirmation = proposedAction != null;
        String cleanReply = ACTION_PATTERN.matcher(aiReply).replaceAll("").trim();
        if (cleanReply.isEmpty()) {
            cleanReply = "I have prepared the requested action. Please confirm below to apply it.";
        }

        messageRepository.save(new AiMessage(conversation, "assistant", cleanReply));
        return new AiResponse(conversation.getId(), cleanReply, true, requiresConfirmation, proposedAction);
    }

    @Transactional
    public Map<String, Object> confirmAction(AiConfirmRequest req) {
        String action = req.getAction().trim().toUpperCase();
        Map<String, Object> payload = req.getPayload() != null ? req.getPayload() : Map.of();

        switch (action) {
            case "CREATE_TASK" -> {
                Task task = new Task();
                task.setTitle(requireText(payload.get("title"), "Title is required"));
                task.setProject(requireText(payload.get("project"), "Project is required"));
                task.setStatus(defaultText(payload.get("status"), "To Do"));
                task.setPriority(defaultText(payload.get("priority"), "Medium"));
                Object due = payload.get("dueDate");
                task.setDueDate(due != null && !due.toString().isBlank() ? due.toString().trim() : null);
                Task saved = taskRepository.save(task);
                return Map.of("status", "created", "task", saved);
            }
            case "UPDATE_TASK" -> {
                Long id = parseId(payload.get("id"));
                Task task = taskRepository.findById(id)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
                if (payload.get("title") != null) task.setTitle(requireText(payload.get("title"), "Title is required"));
                if (payload.get("project") != null) task.setProject(requireText(payload.get("project"), "Project is required"));
                if (payload.get("status") != null) task.setStatus(requireText(payload.get("status"), "Status is required"));
                if (payload.get("priority") != null) task.setPriority(requireText(payload.get("priority"), "Priority is required"));
                if (payload.containsKey("dueDate")) {
                    Object due = payload.get("dueDate");
                    task.setDueDate(due != null && !due.toString().isBlank() ? due.toString().trim() : null);
                }
                Task saved = taskRepository.save(task);
                return Map.of("status", "updated", "task", saved);
            }
            case "DELETE_TASK" -> {
                Long id = parseId(payload.get("id"));
                if (!taskRepository.existsById(id)) {
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found");
                }
                taskRepository.deleteById(id);
                return Map.of("status", "deleted", "id", id);
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported action: " + action);
        }
    }

    public List<AiMessage> getConversationMessages(Long conversationId) {
        if (!conversationRepository.existsById(conversationId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found");
        }
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId);
    }

    @Transactional
    public void deleteConversation(Long conversationId) {
        if (conversationRepository.existsById(conversationId)) {
            conversationRepository.deleteById(conversationId);
        }
    }

    private List<Map<String, String>> buildPromptMessages(Long conversationId) {
        List<Task> tasks = taskRepository.findAll();
        List<Project> projects = projectRepository.findAll();

        StringBuilder context = new StringBuilder();
        context.append("You are TaskFlow Copilot, an intelligent productivity assistant for TaskFlow AI.\n");
        context.append("Today's date: ").append(LocalDate.now()).append("\n");
        context.append("Never invent tasks or project statistics. Only use the live data below.\n\n");
        context.append("PROJECTS:\n");
        for (Project p : projects) {
            context.append("- ").append(p.getName()).append(" (id=").append(p.getId()).append(")\n");
        }
        context.append("\nTASKS:\n");
        for (Task t : tasks) {
            context.append("- id=").append(t.getId())
                    .append(", title=\"").append(t.getTitle()).append("\"")
                    .append(", project=\"").append(t.getProject()).append("\"")
                    .append(", status=\"").append(t.getStatus()).append("\"")
                    .append(", priority=\"").append(t.getPriority()).append("\"")
                    .append(", dueDate=").append(t.getDueDate() != null ? t.getDueDate() : "none")
                    .append("\n");
        }
        context.append("\nIf the user asks to create, update, or delete a task and all required fields (title, project, status, priority) are known, include ONE ```json block at the end of your reply:\n");
        context.append("```json\n{\"action\":\"CREATE_TASK\",\"payload\":{\"title\":\"...\",\"project\":\"...\",\"status\":\"To Do\",\"priority\":\"High\",\"dueDate\":\"YYYY-MM-DD\"}}\n```\n");
        context.append("Valid statuses: To Do, In Progress, Review, Done. Valid priorities: Low, Medium, High.\n");

        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", context.toString()));

        List<AiMessage> history = messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId);
        int start = Math.max(0, history.size() - 10);
        for (int i = start; i < history.size(); i++) {
            AiMessage m = history.get(i);
            messages.add(Map.of("role", m.getRole(), "content", m.getContent()));
        }
        return messages;
    }

    private Map<String, Object> extractProposedAction(String reply) {
        Matcher matcher = ACTION_PATTERN.matcher(reply);
        if (!matcher.find()) return null;
        try {
            return objectMapper.readValue(matcher.group(1), new TypeReference<>() {});
        } catch (Exception e) {
            return null;
        }
    }

    private String requireText(Object value, String message) {
        if (value == null || value.toString().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
        return value.toString().trim();
    }

    private String defaultText(Object value, String fallback) {
        return (value == null || value.toString().isBlank()) ? fallback : value.toString().trim();
    }

    private Long parseId(Object value) {
        if (value == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Task id is required");
        try {
            return Long.parseLong(value.toString());
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid task id");
        }
    }
}
