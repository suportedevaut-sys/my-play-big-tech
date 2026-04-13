package com.clinicakarine.tiss.repository;

import com.clinicakarine.tiss.model.LoteTISS;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LoteTISSRepository extends JpaRepository<LoteTISS, Long> {

    List<LoteTISS> findByPlanoIdAndCompetencia(Long planoId, String competencia);

    List<LoteTISS> findByPlanoIdOrderByCreatedAtDesc(Long planoId);
}
