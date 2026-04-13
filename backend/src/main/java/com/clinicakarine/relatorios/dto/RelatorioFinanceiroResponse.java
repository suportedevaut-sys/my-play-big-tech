package com.clinicakarine.relatorios.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class RelatorioFinanceiroResponse {

    private String periodo;
    private BigDecimal totalEntradas;
    private BigDecimal totalSaidas;
    private BigDecimal saldo;
    private List<ItemFinanceiro> itens;

    @Data
    @Builder
    @AllArgsConstructor
    public static class ItemFinanceiro {
        private String data;
        private String tipo;
        private String categoria;
        private String descricao;
        private BigDecimal valor;
        private String status;
        private String formaPagamento;
    }
}
