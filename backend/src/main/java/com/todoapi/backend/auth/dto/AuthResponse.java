package com.todoapi.backend.auth.dto;

import com.todoapi.backend.auth.dto.UserResponse;

public record AuthResponse(
        String token,
        long expiresIn,
        UserResponse user) {
}
