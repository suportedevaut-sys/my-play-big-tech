package com.clinicakarine.financeiro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class LancamentoRequest {

    @NotBlank
    private String tipo;

    @NotNull
    private Long categoriaId;

    @NotBlank
    private String descricao;

    @NotNull
    private BigDecimal valor;

    @NotNull
    private LocalDate dataVencimento;

    private LocalDate dataPagamento;
    private String formaPagamento;
    private Long planoSaudeId;
    private Long terapeutaId;
    private Long pacienteId;
    private String status;
}
