package com.clinicakarine.tiss.repository;

import com.clinicakarine.tiss.model.FaturamentoPlano;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FaturamentoPlanoRepository extends JpaRepository<FaturamentoPlano, Long> {

    Optional<FaturamentoPlano> findByPlanoIdAndCompetencia(Long planoId, String competencia);

    List<FaturamentoPlano> findByPlanoIdOrderByCompetenciaDesc(Long planoId);

    List<FaturamentoPlano> findByStatusAndDataVencimentoBefore(FaturamentoPlano.Status status, LocalDate data);

    List<FaturamentoPlano> findByPlanoIdAndStatusOrderByCompetenciaDesc(Long planoId, FaturamentoPlano.Status status);

    List<FaturamentoPlano> findByPlanoIdAndDataEnvioBetween(Long planoId, LocalDate inicio, LocalDate fim);
}
