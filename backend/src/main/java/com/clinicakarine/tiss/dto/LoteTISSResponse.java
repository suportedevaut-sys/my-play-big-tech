package com.clinicakarine.tiss.dto;

import com.clinicakarine.tiss.model.LoteTISS;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class LoteTISSResponse {

    private Long id;
    private Long planoId;
    private String planoNome;
    private String competencia;
    private String numeroLote;
    private String status;
    private LocalDate dataEnvio;
    private int totalGuias;
    private LocalDateTime createdAt;

    public static LoteTISSResponse fromEntity(LoteTISS l) {
        LoteTISSResponse r = new LoteTISSResponse();
        r.setId(l.getId());
        r.setPlanoId(l.getPlano().getId());
        r.setPlanoNome(l.getPlano().getNome());
        r.setCompetencia(l.getCompetencia());
        r.setNumeroLote(l.getNumeroLote());
        r.setStatus(l.getStatus().name());
        r.setDataEnvio(l.getDataEnvio());
        r.setTotalGuias(l.getGuias() != null ? l.getGuias().size() : 0);
        r.setCreatedAt(l.getCreatedAt());
        return r;
    }
}
