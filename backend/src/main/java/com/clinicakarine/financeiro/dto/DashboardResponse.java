package com.clinicakarine.financeiro.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@AllArgsConstructor
public class DashboardResponse {

    private BigDecimal entradas;
    private BigDecimal saidas;
    private BigDecimal lucro;
    private List<CategoriaTotal> porCategoria;

    @Data
    @AllArgsConstructor
    public static class CategoriaTotal {
        private String categoriaNome;
        private String categoriaCor;
        private String tipo;
        private BigDecimal total;
    }
}
