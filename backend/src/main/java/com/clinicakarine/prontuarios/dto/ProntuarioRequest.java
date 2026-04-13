package com.clinicakarine.prontuarios.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProntuarioRequest {

    @NotNull(message = "Paciente e obrigatorio")
    private Long pacienteId;

    @NotNull(message = "Terapeuta e obrigatorio")
    private Long terapeutaId;

    @NotNull(message = "Especialidade e obrigatoria")
    private Long especialidadeId;

    private String avaliacaoInicial;
}
