package com.agriconnect.user;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.security.CurrentUser;
import com.agriconnect.user.AuthService.Session;
import com.agriconnect.user.AuthService.UserDto;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
class AuthController {

    record LoginRequest(@NotBlank String mobile, @NotBlank String password) {
    }

    record ChangePasswordRequest(@NotBlank String currentPassword, @NotBlank String newPassword) {
    }

    private final AuthService auth;

    @PostMapping("/login")
    Session login(@Valid @RequestBody LoginRequest body, HttpServletRequest request) {
        return auth.login(body.mobile().strip(), body.password(), request.getRemoteAddr());
    }

    @GetMapping("/me")
    UserDto me(@AuthenticationPrincipal CurrentUser user) {
        return auth.me(user.id());
    }

    @PostMapping("/change-password")
    Session changePassword(@AuthenticationPrincipal CurrentUser user, @Valid @RequestBody ChangePasswordRequest body) {
        return auth.changePassword(user.id(), body.currentPassword(), body.newPassword());
    }
}
