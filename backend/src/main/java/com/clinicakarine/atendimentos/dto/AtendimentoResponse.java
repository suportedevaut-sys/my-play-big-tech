package com.clinicakarine.atendimentos.dto;

import com.clinicakarine.atendimentos.model.Atendimento;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AtendimentoResponse {

    private Long id;
    private Long pacienteId;
    private String pacienteNome;
    private Long pacientePlanoId;
    private Long terapeutaId;
    private String terapeutaNome;
    private Long procedimentoId;
    private String procedimentoDescricao;
    private LocalDateTime dataHora;
    private String status;
    private String statusFinanceiroPaciente;
    private String observacoes;
    private LocalDateTime createdAt;

    public static AtendimentoResponse fromEntity(Atendimento a) {
        AtendimentoResponse r = new AtendimentoResponse();
        r.setId(a.getId());
        r.setPacienteId(a.getPaciente().getId());
        r.setPacienteNome(a.getPaciente().getNome());
        r.setPacientePlanoId(a.getPacientePlano() != null ? a.getPacientePlano().getId() : null);
        r.setTerapeutaId(a.getTerapeuta().getId());
        r.setTerapeutaNome(a.getTerapeuta().getNome());
        r.setProcedimentoId(a.getProcedimento() != null ? a.getProcedimento().getId() : null);
        r.setProcedimentoDescricao(a.getProcedimento() != null ? a.getProcedimento().getDescricao() : null);
        r.setDataHora(a.getDataHora());
        r.setStatus(a.getStatus().name());
        r.setStatusFinanceiroPaciente(a.getPaciente().getStatusFinanceiro().name());
        r.setObservacoes(a.getObservacoes());
        r.setCreatedAt(a.getCreatedAt());
        return r;
    }
}
