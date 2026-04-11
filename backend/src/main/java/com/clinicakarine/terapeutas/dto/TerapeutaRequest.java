package com.clinicakarine.terapeutas.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class TerapeutaRequest {

    @NotBlank
    private String nome;

    @NotBlank
    @Pattern(regexp = "\\d{11}", message = "CPF deve conter exatamente 11 dígitos")
    private String cpf;

    private String registroConselho;
    private String telefone;
    private String email;
    private String tipoContrato;

    @NotNull
    private BigDecimal valorPorSessao;

    private String dataPagamento;
    private DadosBancariosRequest dadosBancarios;
    private List<Long> especialidadeIds;
}
