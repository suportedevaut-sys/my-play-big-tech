package com.clinicakarine.planos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class PlanoSaudeRequest {

    @NotBlank
    private String nome;

    private String codigoOperadoraAns;
    private String tipo;

    @NotNull
    private Integer prazoFaturamentoDia;

    @NotNull
    private Integer prazoPagamentoDias;

    private String portalUrl;
    private String contatoNome;
    private String contatoTelefone;
    private String contatoEmail;
}
