package com.agriconnect.security;

import java.util.List;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

import com.agriconnect.user.AppUser;
import com.agriconnect.user.UserRepository;

import lombok.RequiredArgsConstructor;

/** Turns a verified JWT into the current user, rejecting disabled users and cancelled tokens. */
@Component
@RequiredArgsConstructor
class JwtUserConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRepository users;

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        AppUser user = users.findById(Long.valueOf(jwt.getSubject()))
                .filter(AppUser::isActive)
                .filter(u -> jwt.getClaim(TokenService.VERSION_CLAIM) instanceof Number version
                        && version.intValue() == u.getTokenVersion())
                .orElseThrow(() -> new InvalidBearerTokenException("Login is no longer valid"));
        return new UsernamePasswordAuthenticationToken(new CurrentUser(user.getId(), user.getRole()), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole())));
    }
}
