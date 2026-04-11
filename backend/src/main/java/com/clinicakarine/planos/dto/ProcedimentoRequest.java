package com.clinicakarine.planos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ProcedimentoRequest {

    @NotNull
    private Long planoId;

    @NotBlank
    private String codigoTuss;

    @NotBlank
    private String descricao;

    @NotNull
    private BigDecimal valor;

    private boolean requerAutorizacao;
}
