package com.clinicakarine.prontuarios.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class ProntuarioModeloRequest {

    @NotBlank(message = "Nome e obrigatorio")
    private String nome;

    @NotNull(message = "Especialidade e obrigatoria")
    private Long especialidadeId;

    @Valid
    private List<CampoModeloRequest> campos;
}
