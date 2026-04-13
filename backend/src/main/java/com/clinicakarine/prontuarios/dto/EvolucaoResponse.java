package com.clinicakarine.prontuarios.dto;

import com.clinicakarine.prontuarios.model.Evolucao;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class EvolucaoResponse {

    private Long id;
    private Long prontuarioId;
    private Long atendimentoId;
    private String descricao;
    private String dadosEspecificos;
    private LocalDateTime dataRegistro;
    private LocalDateTime createdAt;

    public static EvolucaoResponse fromEntity(Evolucao e) {
        return EvolucaoResponse.builder()
            .id(e.getId())
            .prontuarioId(e.getProntuario().getId())
            .atendimentoId(e.getAtendimento() != null ? e.getAtendimento().getId() : null)
            .descricao(e.getDescricao())
            .dadosEspecificos(e.getDadosEspecificos())
            .dataRegistro(e.getDataRegistro())
            .createdAt(e.getCreatedAt())
            .build();
    }
}
