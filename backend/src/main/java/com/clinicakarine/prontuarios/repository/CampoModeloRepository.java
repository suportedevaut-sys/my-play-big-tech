package com.clinicakarine.prontuarios.repository;

import com.clinicakarine.prontuarios.model.CampoModelo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CampoModeloRepository extends JpaRepository<CampoModelo, Long> {

    List<CampoModelo> findByModeloIdOrderByOrdemAsc(Long modeloId);
}
