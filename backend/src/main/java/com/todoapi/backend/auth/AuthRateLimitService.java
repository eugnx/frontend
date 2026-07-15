package com.todoapi.backend.auth;

import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.todoapi.backend.common.TooManyRequestsException;

@Service
public class AuthRateLimitService {

    private final Map<String, AttemptWindow> attempts = new ConcurrentHashMap<>();
    private final int maxFailedAttempts;
    private final long lockoutMs;
    private final Clock clock;

    @Autowired
    public AuthRateLimitService(
            @Value("${app.auth.max-failed-attempts}") int maxFailedAttempts,
            @Value("${app.auth.lockout-ms}") long lockoutMs) {
        this(maxFailedAttempts, lockoutMs, Clock.systemUTC());
    }

    private AuthRateLimitService(int maxFailedAttempts, long lockoutMs, Clock clock) {
        this.maxFailedAttempts = maxFailedAttempts;
        this.lockoutMs = lockoutMs;
        this.clock = clock;
    }

    public void assertLoginAllowed(String email, String clientIp) {
        String key = buildKey(email, clientIp);
        AttemptWindow attemptWindow = attempts.get(key);
        if (attemptWindow == null) {
            return;
        }

        long now = clock.millis();
        if (attemptWindow.lockedUntil > now) {
            throw new TooManyRequestsException("Too many login attempts. Please try again later.");
        }

        if (attemptWindow.lockedUntil > 0) {
            attempts.remove(key);
        }
    }

    public void recordFailure(String email, String clientIp) {
        String key = buildKey(email, clientIp);
        long now = clock.millis();

        attempts.compute(key, (ignored, existing) -> {
            AttemptWindow current = existing;
            if (current == null || current.lockedUntil > 0 && current.lockedUntil <= now) {
                current = new AttemptWindow();
            }

            current.failures += 1;
            if (current.failures >= maxFailedAttempts) {
                current.failures = 0;
                current.lockedUntil = now + lockoutMs;
            }

            return current;
        });
    }

    public void recordSuccess(String email, String clientIp) {
        attempts.remove(buildKey(email, clientIp));
    }

    public void clear() {
        attempts.clear();
    }

    private String buildKey(String email, String clientIp) {
        return email.trim().toLowerCase() + "|" + clientIp.trim();
    }

    private static final class AttemptWindow {
        private int failures;
        private long lockedUntil;
    }
}
