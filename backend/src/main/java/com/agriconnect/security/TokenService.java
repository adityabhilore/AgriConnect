package com.agriconnect.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import com.agriconnect.user.AppUser;
import com.agriconnect.user.Role;

@Service
public class TokenService {

    /** Must match the user's current token version, so old tokens can be cancelled. */
    static final String VERSION_CLAIM = "ver";

    private final JwtEncoder encoder;
    private final Clock clock;
    private final Duration ttl;
    private final Duration farmerTtl;

    TokenService(JwtEncoder encoder, Clock clock, @Value("${app.jwt.ttl}") Duration ttl,
            @Value("${app.jwt.farmer-ttl}") Duration farmerTtl) {
        this.encoder = encoder;
        this.clock = clock;
        this.ttl = ttl;
        this.farmerTtl = farmerTtl;
    }

    public record IssuedToken(String value, Instant expiresAt) {
    }

    public IssuedToken issue(AppUser user) {
        Instant now = clock.instant();
        Instant expiresAt = now.plus(user.getRole() == Role.FARMER ? farmerTtl : ttl);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .claim(VERSION_CLAIM, user.getTokenVersion())
                .issuedAt(now)
                .expiresAt(expiresAt)
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return new IssuedToken(encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue(), expiresAt);
    }
}
