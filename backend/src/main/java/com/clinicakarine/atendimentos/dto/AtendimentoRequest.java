package com.clinicakarine.atendimentos.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AtendimentoRequest {

    @NotNull
    private Long pacienteId;

    private Long pacientePlanoId;

    @NotNull
    private Long terapeutaId;

    private Long procedimentoId;

    @NotNull
    private LocalDateTime dataHora;

    private String observacoes;
}
