package com.clinicakarine.prontuarios.dto;

import com.clinicakarine.prontuarios.model.CampoModelo;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CampoModeloRequest {

    @NotBlank(message = "Nome e obrigatorio")
    private String nome;

    @NotBlank(message = "Label e obrigatorio")
    private String label;

    @NotNull(message = "Tipo e obrigatorio")
    private CampoModelo.TipoCampo tipo;

    private boolean obrigatorio;

    private int ordem;

    private String opcoes;
}
