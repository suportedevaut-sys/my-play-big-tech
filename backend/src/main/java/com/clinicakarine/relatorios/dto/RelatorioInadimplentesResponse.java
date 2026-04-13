package com.clinicakarine.relatorios.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class RelatorioInadimplentesResponse {

    private int totalInadimplentes;
    private BigDecimal valorTotalDevido;
    private List<PacienteInadimplente> pacientes;

    @Data
    @Builder
    @AllArgsConstructor
    public static class PacienteInadimplente {
        private Long id;
        private String nome;
        private String cpf;
        private String telefone;
        private int lancamentosAtrasados;
        private BigDecimal valorDevido;
        private String vencimentoMaisAntigo;
    }
}
