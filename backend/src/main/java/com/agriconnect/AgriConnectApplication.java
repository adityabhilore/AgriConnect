package com.agriconnect;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class AgriConnectApplication {

    public static void main(String[] args) {
        SpringApplication.run(AgriConnectApplication.class, args);
    }

    /** "Today" always means today in India, wherever the server runs. */
    @Bean
    Clock clock(@Value("${app.time-zone}") ZoneId zone) {
        return Clock.system(zone);
    }
}
