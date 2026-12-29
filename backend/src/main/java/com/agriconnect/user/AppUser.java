package com.agriconnect.user;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private Role role;

    private String fullName;
    private String mobile;
    /** The number farmers may call; empty when this consultant shows none */
    private String contactMobile;
    private String passwordHash;
    private boolean active = true;
    private boolean mustChangePassword;
    private int tokenVersion;

    public AppUser(Role role, String fullName, String mobile) {
        this.role = role;
        this.fullName = fullName;
        this.mobile = mobile;
    }

    /** Logs this user out everywhere. */
    public void cancelTokens() {
        tokenVersion++;
    }
}
