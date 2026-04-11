package com.clinicakarine.planos.repository;

import com.clinicakarine.planos.model.PlanoSaude;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PlanoSaudeRepository extends JpaRepository<PlanoSaude, Long> {

    List<PlanoSaude> findByAtivoTrue();

    List<PlanoSaude> findByNomeContainingIgnoreCase(String nome);
}
