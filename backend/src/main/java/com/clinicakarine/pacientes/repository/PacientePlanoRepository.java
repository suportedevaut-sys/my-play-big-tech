package com.clinicakarine.pacientes.repository;

import com.clinicakarine.pacientes.model.PacientePlano;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PacientePlanoRepository extends JpaRepository<PacientePlano, Long> {

    List<PacientePlano> findByPacienteId(Long pacienteId);

    List<PacientePlano> findByPlanoSaudeId(Long planoId);
}
