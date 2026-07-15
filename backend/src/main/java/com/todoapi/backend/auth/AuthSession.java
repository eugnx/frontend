package com.todoapi.backend.auth;

import com.todoapi.backend.auth.dto.AuthResponse;

public record AuthSession(
        String token,
        AuthResponse response) {
}
