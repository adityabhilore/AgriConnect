package com.agriconnect.user;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.security.TokenService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    public record UserDto(Long id, Role role, String fullName, String mobile, boolean mustChangePassword) {
        static UserDto of(AppUser u) {
            return new UserDto(u.getId(), u.getRole(), u.getFullName(), u.getMobile(), u.isMustChangePassword());
        }
    }

    public record Session(String token, Instant expiresAt, UserDto user) {
    }

    private final UserRepository users;
    private final PasswordService passwords;
    private final TokenService tokens;
    private final LoginThrottle throttle;

    public Session login(String mobile, String password, String clientIp) {
        String key = mobile + "|" + clientIp;
        throttle.check(key);
        AppUser user = users.findByMobile(mobile).orElse(null);
        if (!passwords.matches(user, password) || !user.isActive()) {
            throttle.failed(key);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong mobile number or password");
        }
        throttle.succeeded(key);
        return session(user);
    }

    public UserDto me(Long userId) {
        return UserDto.of(users.findById(userId).orElseThrow());
    }

    /** Other devices are logged out; the caller continues with the returned token. */
    @Transactional
    public Session changePassword(Long userId, String currentPassword, String newPassword) {
        AppUser user = users.findById(userId).orElseThrow();
        if (!passwords.matches(user, currentPassword)) {
            throw ApiException.badRequest("Current password is wrong");
        }
        passwords.set(user, newPassword, false);
        return session(user);
    }

    private Session session(AppUser user) {
        TokenService.IssuedToken token = tokens.issue(user);
        return new Session(token.value(), token.expiresAt(), UserDto.of(user));
    }
}
