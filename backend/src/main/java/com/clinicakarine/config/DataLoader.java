package com.clinicakarine.config;

import com.clinicakarine.core.model.User;
import com.clinicakarine.core.repository.UserRepository;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataLoader implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EspecialidadeRepository especialidadeRepository;

    private static final List<String> ESPECIALIDADES = List.of(
        "Hidroginastica",
        "Estimulacao Motora Aquatica",
        "Hidroterapia",
        "Fisioterapia",
        "Nutricao",
        "Psicopedagogia",
        "Pilates",
        "Musculacao Terapeutica"
    );

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@clinicakarine.com")) {
            User admin = User.builder()
                .email("admin@clinicakarine.com")
                .password(passwordEncoder.encode("admin123"))
                .nome("Karine (Admin)")
                .role(User.Role.ADMIN)
                .build();
            userRepository.save(admin);
            log.info("Superuser criado: admin@clinicakarine.com / admin123");
        }

        for (String nome : ESPECIALIDADES) {
            if (!especialidadeRepository.existsByNome(nome)) {
                especialidadeRepository.save(Especialidade.builder().nome(nome).build());
            }
        }
        log.info("Especialidades carregadas: {}", ESPECIALIDADES.size());
    }
}
