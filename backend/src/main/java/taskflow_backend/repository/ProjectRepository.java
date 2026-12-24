package taskflow_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import taskflow_backend.model.Project;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    boolean existsByNameIgnoreCase(String name);
}
