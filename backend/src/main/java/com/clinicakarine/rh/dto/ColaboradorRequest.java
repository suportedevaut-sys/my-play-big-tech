package com.clinicakarine.rh.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ColaboradorRequest {

    @NotNull(message = "Terapeuta é obrigatório")
    private Long terapeutaId;

    @NotNull(message = "Tipo de contrato é obrigatório")
    private String tipoContrato;

    @NotNull(message = "Valor por sessão é obrigatório")
    @Positive(message = "Valor deve ser positivo")
    private BigDecimal valorPorSessao;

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
