package com.clinicakarine.prontuarios.dto;

import com.clinicakarine.prontuarios.model.ProntuarioModelo;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ProntuarioModeloResponse {

    private Long id;
    private String nome;
    private Long especialidadeId;
    private String especialidadeNome;
    private boolean ativo;
    private List<CampoModeloResponse> campos;

    public static ProntuarioModeloResponse fromEntity(ProntuarioModelo m) {
        return ProntuarioModeloResponse.builder()
            .id(m.getId())
            .nome(m.getNome())
            .especialidadeId(m.getEspecialidade().getId())
            .especialidadeNome(m.getEspecialidade().getNome())
            .ativo(m.isAtivo())
            .campos(m.getCampos().stream()
                .map(CampoModeloResponse::fromEntity)
                .toList())
            .build();
    }
}
