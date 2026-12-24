package taskflow_backend;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import taskflow_backend.model.Project;
import taskflow_backend.repository.ProjectRepository;

@Configuration
public class ProjectDataInitializer {
    @Bean
    CommandLineRunner seedProjects(ProjectRepository projects) {
        return args -> {
            if (projects.count() == 0) {
                projects.save(new Project("Website Redesign", "Design and improve the product experience.", null, null, "purple", "✳"));
                projects.save(new Project("Mobile App", "Plan and build the mobile application.", null, null, "blue", "◈"));
                projects.save(new Project("Platform API", "Develop and maintain the platform API.", null, null, "orange", "⌘"));
            }
        };
    }
}
