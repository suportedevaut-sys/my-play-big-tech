package com.clinicakarine.terapeutas.dto;

import lombok.Data;

@Data
public class DadosBancariosRequest {

    private String banco;
    private String agencia;
    private String conta;
    private String tipoConta;
    private String pix;
}
