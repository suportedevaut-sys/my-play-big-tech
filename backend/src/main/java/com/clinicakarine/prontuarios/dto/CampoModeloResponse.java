package com.clinicakarine.prontuarios.dto;

import com.clinicakarine.prontuarios.model.CampoModelo;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CampoModeloResponse {

    private Long id;
    private String nome;
    private String label;
    private CampoModelo.TipoCampo tipo;
    private boolean obrigatorio;
    private int ordem;
    private String opcoes;

    public static CampoModeloResponse fromEntity(CampoModelo c) {
        return CampoModeloResponse.builder()
            .id(c.getId())
            .nome(c.getNome())
            .label(c.getLabel())
            .tipo(c.getTipo())
            .obrigatorio(c.isObrigatorio())
            .ordem(c.getOrdem())
            .opcoes(c.getOpcoes())
            .build();
    }
}
