package com.todoapi.backend.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.todoapi.backend.auth.dto.RegisterRequest;
import com.todoapi.backend.task.dto.TaskRequest;
import com.todoapi.backend.auth.AuthRateLimitService;
import com.todoapi.backend.user.UserRepository;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
class TaskControllerIntegrationTests {

    private static final String AUTH_COOKIE_NAME = "TASKFLOW_TEST_SESSION";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private AuthRateLimitService authRateLimitService;

    @BeforeEach
    void setUp() {
        taskRepository.deleteAll();
        userRepository.deleteAll();
        authRateLimitService.clear();
    }

    @Test
    void createAndListTasksForAuthenticatedUser() throws Exception {
        Cookie authCookie = registerAndGetCookie("maha@example.com", "Password123", "Maha");

        mockMvc.perform(post("/api/tasks")
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TaskRequest("Buy groceries", "Milk and bread", false))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Buy groceries"))
                .andExpect(jsonPath("$.completed").value(false));

        mockMvc.perform(get("/api/tasks")
                        .cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Buy groceries"));
    }

    @Test
    void updateAndDeleteOwnTask() throws Exception {
        Cookie authCookie = registerAndGetCookie("maha@example.com", "Password123", "Maha");

        String createdTask = mockMvc.perform(post("/api/tasks")
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TaskRequest("Draft docs", "First draft", false))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long taskId = objectMapper.readTree(createdTask).get("id").asLong();

        mockMvc.perform(put("/api/tasks/{taskId}", taskId)
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TaskRequest("Draft docs", "Finished draft", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true))
                .andExpect(jsonPath("$.description").value("Finished draft"));

        mockMvc.perform(delete("/api/tasks/{taskId}", taskId)
                        .cookie(authCookie))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/tasks/{taskId}", taskId)
                        .cookie(authCookie))
                .andExpect(status().isNotFound());
    }

    @Test
    void usersCannotAccessOtherUsersTasks() throws Exception {
        Cookie ownerCookie = registerAndGetCookie("owner@example.com", "Password123", "Owner");
        Cookie otherCookie = registerAndGetCookie("other@example.com", "Password123", "Other");

        String createdTask = mockMvc.perform(post("/api/tasks")
                        .cookie(ownerCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TaskRequest("Private task", "Only owner can see this", false))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long taskId = objectMapper.readTree(createdTask).get("id").asLong();

        mockMvc.perform(get("/api/tasks/{taskId}", taskId)
                        .cookie(otherCookie))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/tasks/{taskId}", taskId)
                        .cookie(otherCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TaskRequest("Hijacked", "Nope", true))))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/tasks/{taskId}", taskId)
                        .cookie(otherCookie))
                .andExpect(status().isNotFound());
    }

    @Test
    void taskEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isUnauthorized());
    }

    private Cookie registerAndGetCookie(String email, String password, String name) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest(name, email, password))))
                .andExpect(status().isCreated())
                .andReturn();

        Cookie authCookie = result.getResponse().getCookie(AUTH_COOKIE_NAME);
        assertThat(authCookie).isNotNull();
        return authCookie;
    }
}
