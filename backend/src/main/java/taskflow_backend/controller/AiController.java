package taskflow_backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import taskflow_backend.dto.AiConfirmRequest;
import taskflow_backend.dto.AiRequest;
import taskflow_backend.dto.AiResponse;
import taskflow_backend.model.AiMessage;
import taskflow_backend.service.AiService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = {
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5174",
    "https://taskflow-ai-eight-iota.vercel.app"
})
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/chat")
    public AiResponse chat(@Valid @RequestBody AiRequest request, HttpServletRequest httpRequest) {
        String clientIp = httpRequest.getRemoteAddr();
        return aiService.chat(request, clientIp);
    }

    @PostMapping("/confirm")
    public Map<String, Object> confirm(@Valid @RequestBody AiConfirmRequest request) {
        return aiService.confirmAction(request);
    }

    @GetMapping("/conversations/{id}")
    public List<AiMessage> getConversation(@PathVariable Long id) {
        return aiService.getConversationMessages(id);
    }

    @DeleteMapping("/conversations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteConversation(@PathVariable Long id) {
        aiService.deleteConversation(id);
    }
}
