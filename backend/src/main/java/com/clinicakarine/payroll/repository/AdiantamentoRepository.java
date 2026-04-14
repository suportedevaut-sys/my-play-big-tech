package com.clinicakarine.payroll.repository;

import com.clinicakarine.payroll.model.Adiantamento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface AdiantamentoRepository extends JpaRepository<Adiantamento, Long> {

    List<Adiantamento> findByColaboradorIdAndCompetencia(Long colaboradorId, String competencia);

    @Query("SELECT COALESCE(SUM(a.valor), 0) FROM Adiantamento a " +
           "WHERE a.colaborador.id = :colaboradorId AND a.competencia = :competencia")
    BigDecimal sumByColaboradorAndCompetencia(
        @Param("colaboradorId") Long colaboradorId,
        @Param("competencia") String competencia
    );
}
