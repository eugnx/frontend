package com.todoapi.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.todoapi.backend.auth.dto.LoginRequest;
import com.todoapi.backend.auth.dto.RegisterRequest;
import com.todoapi.backend.user.User;
import com.todoapi.backend.user.UserRepository;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerIntegrationTests {

    private static final String AUTH_COOKIE_NAME = "TASKFLOW_TEST_SESSION";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuthRateLimitService authRateLimitService;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
        authRateLimitService.clear();
    }

    @AfterEach
    void tearDown() {
        authRateLimitService.clear();
    }

    @Test
    void registerCreatesUserAndSetsAuthCookie() throws Exception {
        RegisterRequest request = new RegisterRequest("Maha", "maha@example.com", "Password123");

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.expiresIn").value(3600000))
                .andExpect(jsonPath("$.user.email").value("maha@example.com"))
                .andExpect(jsonPath("$.user.name").value("Maha"))
                .andReturn();

        assertThat(result.getResponse().getCookie(AUTH_COOKIE_NAME)).isNotNull();

        User savedUser = userRepository.findByEmail("maha@example.com").orElseThrow();
        assertThat(savedUser.getPasswordHash()).isNotEqualTo("Password123");
        assertThat(savedUser.getPasswordHash()).startsWith("$2");
    }

    @Test
    void loginSetsCookieForValidCredentials() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("Maha", "maha@example.com", "Password123"))))
                .andExpect(status().isCreated());

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest("maha@example.com", "Password123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("maha@example.com"))
                .andReturn();

        assertThat(result.getResponse().getCookie(AUTH_COOKIE_NAME)).isNotNull();
    }

    @Test
    void meEndpointRequiresValidSessionCookie() throws Exception {
        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("Maha", "maha@example.com", "Password123"))))
                .andExpect(status().isCreated())
                .andReturn();

        Cookie authCookie = registerResult.getResponse().getCookie(AUTH_COOKIE_NAME);
        assertThat(authCookie).isNotNull();

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me")
                        .cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("maha@example.com"))
                .andExpect(jsonPath("$.name").value("Maha"));
    }

    @Test
    void logoutClearsSessionCookie() throws Exception {
        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("Maha", "maha@example.com", "Password123"))))
                .andExpect(status().isCreated())
                .andReturn();

        Cookie authCookie = registerResult.getResponse().getCookie(AUTH_COOKIE_NAME);
        assertThat(authCookie).isNotNull();

        MvcResult logoutResult = mockMvc.perform(post("/api/auth/logout").cookie(authCookie))
                .andExpect(status().isNoContent())
                .andReturn();

        Cookie clearedCookie = logoutResult.getResponse().getCookie(AUTH_COOKIE_NAME);
        assertThat(clearedCookie).isNotNull();
        assertThat(clearedCookie.getMaxAge()).isZero();
    }

    @Test
    void repeatedFailedLoginsAreRateLimited() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("Maha", "maha@example.com", "Password123"))))
                .andExpect(status().isCreated());

        for (int attempt = 0; attempt < 3; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(
                                    new LoginRequest("maha@example.com", "WrongPassword123"))))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest("maha@example.com", "Password123"))))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Too many login attempts. Please try again later."));
    }
}
