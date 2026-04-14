package com.clinicakarine.payroll.repository;

import com.clinicakarine.payroll.model.FolhaPagamento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FolhaPagamentoRepository extends JpaRepository<FolhaPagamento, Long> {

    List<FolhaPagamento> findByCompetenciaOrderByDataPagamento(String competencia);

    Optional<FolhaPagamento> findByColaboradorIdAndCompetencia(Long colaboradorId, String competencia);
}
