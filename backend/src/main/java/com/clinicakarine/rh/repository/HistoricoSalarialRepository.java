package com.clinicakarine.rh.repository;

import com.clinicakarine.rh.model.HistoricoSalarial;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistoricoSalarialRepository extends JpaRepository<HistoricoSalarial, Long> {

    List<HistoricoSalarial> findByColaboradorIdOrderByDataAlteracaoDesc(Long colaboradorId);
}
