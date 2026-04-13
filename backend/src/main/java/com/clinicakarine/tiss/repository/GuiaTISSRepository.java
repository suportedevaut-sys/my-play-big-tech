package com.clinicakarine.tiss.repository;

import com.clinicakarine.tiss.model.GuiaTISS;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GuiaTISSRepository extends JpaRepository<GuiaTISS, Long> {

    List<GuiaTISS> findByLoteId(Long loteId);

    List<GuiaTISS> findByStatusAndLoteIsNull(GuiaTISS.Status status);

    List<GuiaTISS> findByAtendimentoId(Long atendimentoId);
}
