package taskflow_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import taskflow_backend.model.Task;
import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByProject(String project);
}
