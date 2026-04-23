package com.clinicakarine.atendimentos.repository;

import com.clinicakarine.atendimentos.model.Atendimento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AtendimentoRepository extends JpaRepository<Atendimento, Long>, JpaSpecificationExecutor<Atendimento> {

    @Query("SELECT a FROM Atendimento a WHERE a.dataHora >= :inicio AND a.dataHora < :fim ORDER BY a.dataHora")
    List<Atendimento> findByDataHoje(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    List<Atendimento> findByTerapeutaIdAndDataHoraBetween(Long terapeutaId, LocalDateTime inicio, LocalDateTime fim);

    List<Atendimento> findByTerapeutaIdAndStatusAndDataHoraBetween(
        Long terapeutaId, Atendimento.Status status, LocalDateTime inicio, LocalDateTime fim
    );

    @Query("SELECT COUNT(a) FROM Atendimento a WHERE a.terapeuta.id = :terapeutaId " +
           "AND a.status = 'REALIZADO' AND a.dataHora >= :inicio AND a.dataHora < :fim")
    int countRealizadosByTerapeutaAndPeriodo(
        @Param("terapeutaId") Long terapeutaId,
        @Param("inicio") LocalDateTime inicio,
        @Param("fim") LocalDateTime fim
    );

    @Query("SELECT a FROM Atendimento a WHERE a.paciente.id = :pacienteId AND a.dataHora >= :apartirDe " +
           "AND a.status <> com.clinicakarine.atendimentos.model.Atendimento.Status.CANCELADO ORDER BY a.dataHora")
    List<Atendimento> findFuturosByPaciente(@Param("pacienteId") Long pacienteId, @Param("apartirDe") LocalDateTime apartirDe);
}
