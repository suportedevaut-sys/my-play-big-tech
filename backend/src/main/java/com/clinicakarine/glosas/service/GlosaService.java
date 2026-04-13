package com.clinicakarine.glosas.service;

import com.clinicakarine.glosas.dto.GlosaDashboardResponse;
import com.clinicakarine.glosas.dto.GlosaResponse;
import com.clinicakarine.glosas.model.Glosa;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.tiss.model.GuiaTISS;
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GlosaService {

    private final GlosaRepository glosaRepository;
    private final GuiaTISSRepository guiaRepository;

    @Transactional(readOnly = true)
    public List<GlosaResponse> listarTodas() {
        return glosaRepository.findAll().stream()
            .map(GlosaResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<GlosaResponse> listarPorStatus(String status) {
        return glosaRepository.findByStatus(Glosa.Status.valueOf(status)).stream()
            .map(GlosaResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public GlosaDashboardResponse dashboard() {
        return new GlosaDashboardResponse(
            glosaRepository.countByStatus(Glosa.Status.PENDENTE),
            glosaRepository.countByStatus(Glosa.Status.CONTESTADA),
            glosaRepository.countByStatus(Glosa.Status.ACEITA),
            glosaRepository.countByStatus(Glosa.Status.REVERTIDA),
            glosaRepository.sumValorPendente(),
            glosaRepository.sumValorRevertida()
        );
    }

    @Transactional
    public GlosaResponse contestar(Long id, String justificativa) {
        Glosa g = findOrThrow(id);
        g.setStatus(Glosa.Status.CONTESTADA);
        g.setJustificativaContestacao(justificativa);
        g.setDataContestacao(LocalDate.now());
        return GlosaResponse.fromEntity(glosaRepository.save(g));
    }

    @Transactional
    public GlosaResponse aceitar(Long id) {
        Glosa g = findOrThrow(id);
        g.setStatus(Glosa.Status.ACEITA);
        g.setDataResolucao(LocalDate.now());

        // Marcar guia como glosada
        GuiaTISS guia = g.getGuia();
        guia.setValorGlosado(
            (guia.getValorGlosado() != null ? guia.getValorGlosado() : BigDecimal.ZERO)
                .add(g.getValorGlosado())
        );
        guia.setStatus(GuiaTISS.Status.GLOSADA_PARCIAL);
        guiaRepository.save(guia);

        return GlosaResponse.fromEntity(glosaRepository.save(g));
    }

    @Transactional
    public GlosaResponse reverter(Long id) {
        Glosa g = findOrThrow(id);
        g.setStatus(Glosa.Status.REVERTIDA);
        g.setDataResolucao(LocalDate.now());
        return GlosaResponse.fromEntity(glosaRepository.save(g));
    }

    private Glosa findOrThrow(Long id) {
        return glosaRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Glosa não encontrada"));
    }
}
