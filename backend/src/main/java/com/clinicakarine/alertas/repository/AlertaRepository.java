package com.clinicakarine.alertas.repository;

import com.clinicakarine.alertas.model.Alerta;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AlertaRepository extends JpaRepository<Alerta, Long> {

    List<Alerta> findByLidaFalseOrderByCreatedAtDesc();

    List<Alerta> findAllByOrderByCreatedAtDesc();

    long countByLidaFalse();

    boolean existsByTipoAndEntityIdAndLidaFalse(Alerta.Tipo tipo, Long entityId);
}
