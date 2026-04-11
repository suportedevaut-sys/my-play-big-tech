package com.clinicakarine.planos.dto;

import com.clinicakarine.planos.model.PlanoSaude;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class PlanoSaudeResponse {

    private Long id;
    private String nome;
    private String codigoOperadoraAns;
    private String tipo;
    private Integer prazoFaturamentoDia;
    private Integer prazoPagamentoDias;
    private String portalUrl;
    private String contatoNome;
    private String contatoTelefone;
    private String contatoEmail;
    private boolean ativo;
    private LocalDateTime createdAt;

    public static PlanoSaudeResponse fromEntity(PlanoSaude p) {
        PlanoSaudeResponse r = new PlanoSaudeResponse();
        r.setId(p.getId());
        r.setNome(p.getNome());
        r.setCodigoOperadoraAns(p.getCodigoOperadoraAns());
        r.setTipo(p.getTipo().name());
        r.setPrazoFaturamentoDia(p.getPrazoFaturamentoDia());
        r.setPrazoPagamentoDias(p.getPrazoPagamentoDias());
        r.setPortalUrl(p.getPortalUrl());
        r.setContatoNome(p.getContatoNome());
        r.setContatoTelefone(p.getContatoTelefone());
        r.setContatoEmail(p.getContatoEmail());
        r.setAtivo(p.isAtivo());
        r.setCreatedAt(p.getCreatedAt());
        return r;
    }
}
