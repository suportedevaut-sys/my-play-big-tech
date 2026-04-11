package com.clinicakarine.pacientes.dto;

import com.clinicakarine.pacientes.model.Paciente;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class PacienteResponse {

    private Long id;
    private String nome;
    private String cpf;
    private String telefone;
    private String email;
    private LocalDate dataNascimento;
    private String endereco;
    private String statusFinanceiro;
    private String observacoes;
    private boolean ativo;
    private LocalDateTime createdAt;
    private List<PacientePlanoResponse> planos;

    public static PacienteResponse fromEntity(Paciente p) {
        PacienteResponse r = new PacienteResponse();
        r.setId(p.getId());
        r.setNome(p.getNome());
        r.setCpf(p.getCpf());
        r.setTelefone(p.getTelefone());
        r.setEmail(p.getEmail());
        r.setDataNascimento(p.getDataNascimento());
        r.setEndereco(p.getEndereco());
        r.setStatusFinanceiro(p.getStatusFinanceiro().name());
        r.setObservacoes(p.getObservacoes());
        r.setAtivo(p.isAtivo());
        r.setCreatedAt(p.getCreatedAt());
        if (p.getPlanos() != null) {
            r.setPlanos(p.getPlanos().stream()
                .map(PacientePlanoResponse::fromEntity)
                .toList());
        }
        return r;
    }
}
