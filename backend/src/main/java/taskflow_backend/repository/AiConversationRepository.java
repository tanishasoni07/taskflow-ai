package taskflow_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import taskflow_backend.model.AiConversation;

public interface AiConversationRepository extends JpaRepository<AiConversation, Long> {
}
