package com.agriconnect.user;

import java.nio.charset.StandardCharsets;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.agriconnect.common.ApiException;

@Service
public class PasswordService {

    private static final int MIN_LENGTH = 6;
    private static final int BCRYPT_MAX_BYTES = 72;

    private final PasswordEncoder encoder;
    private final String dummyHash;

    PasswordService(PasswordEncoder encoder) {
        this.encoder = encoder;
        this.dummyHash = encoder.encode("no-such-user");
    }

    /** @param temporary true when someone else chose it, so the user should replace it */
    public void set(AppUser user, String password, boolean temporary) {
        if (password == null || password.length() < MIN_LENGTH) {
            throw ApiException.badRequest("Password must be at least " + MIN_LENGTH + " characters");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw ApiException.badRequest("Password is too long");
        }
        user.setPasswordHash(encoder.encode(password));
        user.setMustChangePassword(temporary);
        user.cancelTokens();
    }

    /** Takes the same time whether or not the user exists. */
    public boolean matches(AppUser userOrNull, String password) {
        boolean matches = encoder.matches(password, userOrNull == null ? dummyHash : userOrNull.getPasswordHash());
        return matches && userOrNull != null;
    }
}
