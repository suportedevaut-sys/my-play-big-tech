package com.clinicakarine.rh.dto;

import com.clinicakarine.rh.model.HistoricoSalarial;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class HistoricoSalarialResponse {

    private Long id;
    private BigDecimal valorAnterior;
    private BigDecimal valorNovo;
    private LocalDateTime dataAlteracao;
    private String motivo;

    public static HistoricoSalarialResponse fromEntity(HistoricoSalarial h) {
        HistoricoSalarialResponse r = new HistoricoSalarialResponse();
        r.setId(h.getId());
        r.setValorAnterior(h.getValorAnterior());
        r.setValorNovo(h.getValorNovo());
        r.setDataAlteracao(h.getDataAlteracao());
        r.setMotivo(h.getMotivo());
        return r;
    }
}
