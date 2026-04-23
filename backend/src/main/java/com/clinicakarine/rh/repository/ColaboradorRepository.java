package com.clinicakarine.rh.repository;

import com.clinicakarine.rh.model.Colaborador;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ColaboradorRepository extends JpaRepository<Colaborador, Long> {

    List<Colaborador> findByStatusOrderByTerapeuta_Nome(Colaborador.Status status);

    @Query("SELECT c FROM Colaborador c LEFT JOIN c.terapeuta t WHERE c.status IN :statuses ORDER BY COALESCE(c.nome, t.nome)")
    List<Colaborador> findByStatusInOrderByTerapeuta_Nome(@Param("statuses") List<Colaborador.Status> statuses);

    Optional<Colaborador> findByTerapeutaId(Long terapeutaId);

    boolean existsByTerapeutaId(Long terapeutaId);
}
