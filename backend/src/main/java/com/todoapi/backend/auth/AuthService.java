package com.todoapi.backend.auth;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.todoapi.backend.auth.dto.AuthResponse;
import com.todoapi.backend.auth.dto.LoginRequest;
import com.todoapi.backend.auth.dto.RegisterRequest;
import com.todoapi.backend.auth.dto.UserResponse;
import com.todoapi.backend.common.DuplicateResourceException;
import com.todoapi.backend.user.User;
import com.todoapi.backend.user.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AuthRateLimitService authRateLimitService;

    @Transactional
    public AuthSession register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("An account with that email already exists.");
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));

        User savedUser = userRepository.save(user);
        return buildAuthResponse(savedUser);
    }

    public AuthSession login(LoginRequest request, String clientIp) {
        String normalizedEmail = normalizeEmail(request.email());
        authRateLimitService.assertLoginAllowed(normalizedEmail, clientIp);

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(normalizedEmail, request.password()));
            authRateLimitService.recordSuccess(normalizedEmail, clientIp);
        } catch (BadCredentialsException ex) {
            authRateLimitService.recordFailure(normalizedEmail, clientIp);
            throw ex;
        }

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalStateException("Authenticated user could not be found."));

        return buildAuthResponse(user);
    }

    public UserResponse currentUser(User user) {
        return UserResponse.from(user);
    }

    private AuthSession buildAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        return new AuthSession(token, new AuthResponse(jwtService.getExpirationMs(), UserResponse.from(user)));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
