package com.clinicakarine.rh.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ColaboradorRequest {

    private Long terapeutaId;

    private String nome;

    private String cpf;

    private String cargo;

    private String setor;

    @NotNull(message = "Tipo de contrato é obrigatório")
    private String tipoContrato;

    @Positive(message = "Valor deve ser positivo")
    private BigDecimal valorPorSessao;

    @Positive(message = "Salario deve ser positivo")
    private BigDecimal salarioFixo;

    private Integer cargaHorariaSemanal;

    @NotNull(message = "Data de admissão é obrigatória")
    private LocalDate dataAdmissao;

    private String dataPagamento;

    private String observacoes;

    private DadosBancariosRequest dadosBancarios;

    @Data
    public static class DadosBancariosRequest {
        private String banco;
        private String agencia;
        private String conta;
        private String tipoConta;
        private String pix;
    }
}
