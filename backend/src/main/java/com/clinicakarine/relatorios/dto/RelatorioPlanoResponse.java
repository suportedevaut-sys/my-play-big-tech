package com.clinicakarine.relatorios.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class RelatorioPlanoResponse {

    private String periodo;
    private List<ResumoPlano> planos;

    @Data
    @Builder
    @AllArgsConstructor
    public static class ResumoPlano {
        private Long id;
        private String nome;
        private int totalGuias;
        private BigDecimal totalFaturado;
        private BigDecimal totalPago;
        private BigDecimal totalGlosado;
        private BigDecimal percentualGlosa;
    }
}
