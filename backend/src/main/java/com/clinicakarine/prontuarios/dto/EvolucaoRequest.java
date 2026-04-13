package com.clinicakarine.prontuarios.dto;

import lombok.Data;

@Data
public class EvolucaoRequest {

    private Long atendimentoId;

    private String descricao;

    private String dadosEspecificos;
}
