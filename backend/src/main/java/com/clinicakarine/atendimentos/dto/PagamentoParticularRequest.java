package com.clinicakarine.atendimentos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PagamentoParticularRequest {

    @NotBlank
    private String formaPagamento;

    @NotNull
    private BigDecimal valor;
}
