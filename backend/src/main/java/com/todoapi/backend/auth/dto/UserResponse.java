package com.todoapi.backend.auth.dto;

import java.time.Instant;

import com.todoapi.backend.user.User;

public record UserResponse(
        Long id,
        String name,
        String email,
        Instant createdAt) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getCreatedAt());
    }
}
