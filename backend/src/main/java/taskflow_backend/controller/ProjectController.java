package taskflow_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import taskflow_backend.model.Project;
import taskflow_backend.model.Task;
import taskflow_backend.repository.ProjectRepository;
import taskflow_backend.repository.TaskRepository;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "https://taskflow-ai-eight-iota.vercel.app"})
public class ProjectController {
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;

    public ProjectController(ProjectRepository projectRepository, TaskRepository taskRepository) {
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
    }

    @GetMapping
    public List<Project> getProjects() {
        return projectRepository.findAll();
    }

    @GetMapping("/{id}")
    public Project getProject(@PathVariable Long id) {
        return projectRepository.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Project createProject(@RequestBody Project project) {
        String name = requireText(project.getName(), "Project name is required");
        if (projectRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A project with this name already exists");
        }
        project.setName(name);
        if (project.getColor() == null || project.getColor().isBlank()) project.setColor("purple");
        if (project.getIcon() == null || project.getIcon().isBlank()) project.setIcon("✳");
        return projectRepository.save(project);
    }

    @PutMapping("/{id}")
    public Project updateProject(@PathVariable Long id, @RequestBody Project input) {
        Project project = getProject(id);
        String newName = requireText(input.getName(), "Project name is required");
        boolean duplicate = projectRepository.findAll().stream()
            .anyMatch(p -> !p.getId().equals(id) && p.getName().equalsIgnoreCase(newName));
        if (duplicate) throw new ResponseStatusException(HttpStatus.CONFLICT, "A project with this name already exists");

        String oldName = project.getName();
        project.setName(newName);
        project.setDescription(input.getDescription());
        project.setStartDate(input.getStartDate());
        project.setDueDate(input.getDueDate());
        project.setColor(input.getColor() == null || input.getColor().isBlank() ? "purple" : input.getColor());
        project.setIcon(input.getIcon() == null || input.getIcon().isBlank() ? "✳" : input.getIcon());

        if (!oldName.equals(newName)) {
            List<Task> linkedTasks = taskRepository.findByProject(oldName);
            linkedTasks.forEach(task -> task.setProject(newName));
            taskRepository.saveAll(linkedTasks);
        }
        return projectRepository.save(project);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProject(@PathVariable Long id) {
        Project project = getProject(id);
        if (!taskRepository.findByProject(project.getName()).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "This project still has tasks. Reassign or delete those tasks before deleting the project.");
        }
        projectRepository.delete(project);
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }
}
