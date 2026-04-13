package com.clinicakarine.config;

import net.javacrumbs.shedlock.core.LockProvider;
import net.javacrumbs.shedlock.core.SimpleLock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;

import java.util.Optional;

@Configuration
@Profile("test")
public class TestShedLockConfig {

    @Bean
    @Primary
    public LockProvider testLockProvider() {
        return lockConfiguration -> Optional.of((SimpleLock) () -> {});
    }
}
