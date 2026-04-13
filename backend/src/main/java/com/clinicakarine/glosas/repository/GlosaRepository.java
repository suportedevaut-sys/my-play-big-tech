package com.clinicakarine.glosas.repository;

import com.clinicakarine.glosas.model.Glosa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;

public interface GlosaRepository extends JpaRepository<Glosa, Long> {

    List<Glosa> findByStatus(Glosa.Status status);

    List<Glosa> findByGuiaId(Long guiaId);

    @Query("SELECT COALESCE(SUM(g.valorGlosado), 0) FROM Glosa g WHERE g.status = 'PENDENTE'")
    BigDecimal sumValorPendente();

    @Query("SELECT COALESCE(SUM(g.valorGlosado), 0) FROM Glosa g WHERE g.status = 'REVERTIDA'")
    BigDecimal sumValorRevertida();

    long countByStatus(Glosa.Status status);
}
