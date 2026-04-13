package com.clinicakarine.prontuarios.repository;

import com.clinicakarine.prontuarios.model.Evolucao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EvolucaoRepository extends JpaRepository<Evolucao, Long> {

    List<Evolucao> findByProntuarioIdOrderByDataRegistroDesc(Long prontuarioId);
}
