package com.agriconnect.user;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.agriconnect.common.ApiException;

import lombok.RequiredArgsConstructor;

/** Slows down password guessing. Kept in memory, which is enough for a single server. */
@Component
@RequiredArgsConstructor
class LoginThrottle {

    private static final int MAX_FAILURES = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private record Failures(int count, Instant since) {
    }

    private final Map<String, Failures> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    /** Counts the attempt before the password is checked, so many guesses in the same moment do not slip through. */
    void attempt(String key) {
        failures.values().removeIf(this::expired);
        Failures f = failures.merge(key, new Failures(1, clock.instant()),
                (old, first) -> new Failures(old.count() + 1, old.since()));
        if (f.count() > MAX_FAILURES) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many wrong attempts. Please try again after 15 minutes.");
        }
    }

    void succeeded(String key) {
        failures.remove(key);
    }

    private boolean expired(Failures f) {
        return f.since().plus(WINDOW).isBefore(clock.instant());
    }
}
