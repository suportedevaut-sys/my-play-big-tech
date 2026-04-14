package com.clinicakarine.rh.repository;

import com.clinicakarine.rh.model.Colaborador;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ColaboradorRepository extends JpaRepository<Colaborador, Long> {

    List<Colaborador> findByStatusOrderByTerapeuta_Nome(Colaborador.Status status);

    List<Colaborador> findByStatusInOrderByTerapeuta_Nome(List<Colaborador.Status> statuses);

    Optional<Colaborador> findByTerapeutaId(Long terapeutaId);

    boolean existsByTerapeutaId(Long terapeutaId);
}
