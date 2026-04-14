package com.clinicakarine.terapeutas.dto;

import com.clinicakarine.terapeutas.model.Terapeuta;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class TerapeutaResponse {

    private Long id;
    private String nome;
    private String cpf;
    private String registroConselho;
    private String telefone;
    private String email;
    private boolean ativo;
    private LocalDateTime createdAt;
    private List<String> especialidades;

    public static TerapeutaResponse fromEntity(Terapeuta t) {
        TerapeutaResponse r = new TerapeutaResponse();
        r.setId(t.getId());
        r.setNome(t.getNome());
        r.setCpf(t.getCpf());
        r.setRegistroConselho(t.getRegistroConselho());
        r.setTelefone(t.getTelefone());
        r.setEmail(t.getEmail());
        r.setAtivo(t.isAtivo());
        r.setCreatedAt(t.getCreatedAt());
        if (t.getEspecialidades() != null) {
            r.setEspecialidades(t.getEspecialidades().stream()
                .map(e -> e.getNome())
                .sorted()
                .toList());
        }
        return r;
    }
}
