package com.todoapi.backend.auth.dto;

import com.todoapi.backend.auth.dto.UserResponse;

public record AuthResponse(
        long expiresIn,
        UserResponse user) {
}
