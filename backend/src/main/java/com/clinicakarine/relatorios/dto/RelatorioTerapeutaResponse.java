package com.clinicakarine.relatorios.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class RelatorioTerapeutaResponse {

    private String periodo;
    private List<ResumoTerapeuta> terapeutas;

    @Data
    @Builder
    @AllArgsConstructor
    public static class ResumoTerapeuta {
        private Long id;
        private String nome;
        private int totalAtendimentos;
        private int realizados;
        private int cancelados;
        private BigDecimal valorPorSessao;
        private BigDecimal totalFaturado;
    }
}
