package com.agriconnect.security;

import com.agriconnect.user.Role;

/** The logged-in person, injected with {@code @AuthenticationPrincipal}. */
public record CurrentUser(Long id, Role role) {
}
