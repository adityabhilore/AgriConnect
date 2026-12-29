package com.agriconnect.user;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import lombok.extern.slf4j.Slf4j;

/** There is no public sign-up: the first consultant login comes from the server's .env. */
@Slf4j
@Component
class ConsultantSeeder implements ApplicationRunner {

    private final UserRepository users;
    private final PasswordService passwords;
    private final String name;
    private final String mobile;
    private final String password;

    ConsultantSeeder(UserRepository users, PasswordService passwords,
            @Value("${app.consultant.name}") String name,
            @Value("${app.consultant.mobile}") String mobile,
            @Value("${app.consultant.password}") String password) {
        this.users = users;
        this.passwords = passwords;
        this.name = name.strip();
        this.mobile = mobile.strip();
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.existsByRole(Role.CONSULTANT)) {
            return;
        }
        if (name.isEmpty() || !mobile.matches("[6-9]\\d{9}") || password.isEmpty()) {
            log.warn("No consultant exists yet. Set CONSULTANT_NAME, CONSULTANT_MOBILE (10 digits) and "
                    + "CONSULTANT_PASSWORD in backend/.env and restart.");
            return;
        }
        AppUser consultant = new AppUser(Role.CONSULTANT, name, mobile);
        passwords.set(consultant, password, false);
        users.save(consultant);
        log.info("Created the consultant login");
    }
}
