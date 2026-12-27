
package taskflow_backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import taskflow_backend.model.Task;
import taskflow_backend.repository.TaskRepository;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(origins = {
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5174",
    "https://taskflow-ai-eight-iota.vercel.app"
})
public class TaskController {

    private final TaskRepository taskRepository;

    public TaskController(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    @GetMapping
    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    @GetMapping("/{id}")
    public Task getTaskById(@PathVariable Long id) {
        return taskRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Task not found"
            ));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Task createTask(@RequestBody Task task) {
        task.setTitle(requireText(task.getTitle(), "Title is required"));
        task.setProject(requireText(task.getProject(), "Project is required"));
        task.setStatus(requireText(task.getStatus(), "Status is required"));
        task.setPriority(requireText(task.getPriority(), "Priority is required"));

        return taskRepository.save(task);
    }

    @PutMapping("/{id}")
    public Task updateTask(@PathVariable Long id,
                           @RequestBody Task updatedTask) {
        Task task = getTaskById(id);

        task.setTitle(requireText(updatedTask.getTitle(), "Title is required"));
        task.setProject(requireText(updatedTask.getProject(), "Project is required"));
        task.setStatus(requireText(updatedTask.getStatus(), "Status is required"));
        task.setPriority(requireText(updatedTask.getPriority(), "Priority is required"));
        task.setDueDate(updatedTask.getDueDate());

        return taskRepository.save(task);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable Long id) {
        if (!taskRepository.existsById(id)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Task not found"
            );
        }

        taskRepository.deleteById(id);
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }
}
