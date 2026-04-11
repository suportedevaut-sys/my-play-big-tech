package com.clinicakarine.planos.repository;

import com.clinicakarine.planos.model.TabelaProcedimento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TabelaProcedimentoRepository extends JpaRepository<TabelaProcedimento, Long> {

    List<TabelaProcedimento> findByPlanoIdAndAtivoTrue(Long planoId);

    List<TabelaProcedimento> findByPlanoId(Long planoId);
}
