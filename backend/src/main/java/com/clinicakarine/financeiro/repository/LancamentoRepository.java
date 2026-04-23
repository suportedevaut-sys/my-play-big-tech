package com.clinicakarine.financeiro.repository;

import com.clinicakarine.financeiro.model.Lancamento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface LancamentoRepository extends JpaRepository<Lancamento, Long>, JpaSpecificationExecutor<Lancamento> {

    List<Lancamento> findByTipoAndStatusAndDataPagamentoBetween(
        Lancamento.Tipo tipo, Lancamento.Status status, LocalDate inicio, LocalDate fim
    );

    @Query("SELECT COALESCE(SUM(l.valor), 0) FROM Lancamento l " +
           "WHERE l.tipo = :tipo AND l.status = 'PAGO' " +
           "AND l.dataPagamento BETWEEN :inicio AND :fim")
    BigDecimal sumByTipoAndPeriodo(
        @Param("tipo") Lancamento.Tipo tipo,
        @Param("inicio") LocalDate inicio,
        @Param("fim") LocalDate fim
    );

    List<Lancamento> findByDataVencimentoBetween(LocalDate inicio, LocalDate fim);

    List<Lancamento> findByStatusAndDataVencimentoBefore(Lancamento.Status status, LocalDate data);

    @Query("SELECT DISTINCT l.paciente.id FROM Lancamento l " +
           "WHERE l.paciente IS NOT NULL AND l.status = 'ATRASADO' " +
           "AND l.dataVencimento <= :limite")
    List<Long> findPacienteIdsComLancamentoAtrasadoAntesDe(@Param("limite") LocalDate limite);

    @Query("SELECT COUNT(l) > 0 FROM Lancamento l " +
           "WHERE l.paciente.id = :pacienteId AND l.status = 'ATRASADO'")
    boolean existsAtrasadoByPacienteId(@Param("pacienteId") Long pacienteId);
}
