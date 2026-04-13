package com.clinicakarine.prontuarios.repository;

import com.clinicakarine.prontuarios.model.Prontuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProntuarioRepository extends JpaRepository<Prontuario, Long> {

    List<Prontuario> findByPacienteIdOrderByCreatedAtDesc(Long pacienteId);

    List<Prontuario> findByTerapeutaIdOrderByCreatedAtDesc(Long terapeutaId);

    Optional<Prontuario> findByPacienteIdAndEspecialidadeIdAndStatus(
        Long pacienteId, Long especialidadeId, Prontuario.Status status);
}
