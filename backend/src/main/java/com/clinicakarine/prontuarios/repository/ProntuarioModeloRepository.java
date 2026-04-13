package com.clinicakarine.prontuarios.repository;

import com.clinicakarine.prontuarios.model.ProntuarioModelo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProntuarioModeloRepository extends JpaRepository<ProntuarioModelo, Long> {

    Optional<ProntuarioModelo> findByEspecialidadeId(Long especialidadeId);

    boolean existsByEspecialidadeId(Long especialidadeId);
}
