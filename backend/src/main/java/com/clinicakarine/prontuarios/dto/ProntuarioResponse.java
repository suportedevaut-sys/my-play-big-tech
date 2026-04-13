package com.clinicakarine.prontuarios.dto;

import com.clinicakarine.prontuarios.model.Prontuario;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class ProntuarioResponse {

    private Long id;
    private Long pacienteId;
    private String pacienteNome;
    private Long terapeutaId;
    private String terapeutaNome;
    private Long especialidadeId;
    private String especialidadeNome;
    private Long modeloId;
    private String avaliacaoInicial;
    private Prontuario.Status status;
    private int totalEvolucoes;
    private Long version;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static ProntuarioResponse fromEntity(Prontuario p) {
        return ProntuarioResponse.builder()
            .id(p.getId())
            .pacienteId(p.getPaciente().getId())
            .pacienteNome(p.getPaciente().getNome())
            .terapeutaId(p.getTerapeuta().getId())
            .terapeutaNome(p.getTerapeuta().getNome())
            .especialidadeId(p.getEspecialidade().getId())
            .especialidadeNome(p.getEspecialidade().getNome())
            .modeloId(p.getModelo() != null ? p.getModelo().getId() : null)
            .avaliacaoInicial(p.getAvaliacaoInicial())
            .status(p.getStatus())
            .totalEvolucoes(p.getEvolucoes() != null ? p.getEvolucoes().size() : 0)
            .version(p.getVersion())
            .createdAt(p.getCreatedAt())
            .updatedAt(p.getUpdatedAt())
            .build();
    }
}
