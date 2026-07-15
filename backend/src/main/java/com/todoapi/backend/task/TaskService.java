package com.todoapi.backend.task;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.todoapi.backend.common.ResourceNotFoundException;
import com.todoapi.backend.task.dto.TaskRequest;
import com.todoapi.backend.task.dto.TaskResponse;
import com.todoapi.backend.user.User;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;

    public List<TaskResponse> getTasksForUser(User user) {
        return taskRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    public TaskResponse getTaskForUser(Long taskId, User user) {
        return TaskResponse.from(findOwnedTask(taskId, user));
    }

    @Transactional
    public TaskResponse createTask(TaskRequest request, User user) {
        Task task = new Task();
        task.setTitle(request.title());
        task.setDescription(request.description());
        task.setCompleted(request.completed());
        task.setUser(user);

        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse updateTask(Long taskId, TaskRequest request, User user) {
        Task task = findOwnedTask(taskId, user);
        task.setTitle(request.title());
        task.setDescription(request.description());
        task.setCompleted(request.completed());

        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public void deleteTask(Long taskId, User user) {
        Task task = findOwnedTask(taskId, user);
        taskRepository.delete(task);
    }

    private Task findOwnedTask(Long taskId, User user) {
        return taskRepository.findByIdAndUserId(taskId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
    }
}
