package com.agriconnect.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByMobile(String mobile);

    boolean existsByMobile(String mobile);

    boolean existsByRole(Role role);
}
