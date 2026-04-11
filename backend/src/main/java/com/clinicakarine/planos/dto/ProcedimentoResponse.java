package com.clinicakarine.planos.dto;

import com.clinicakarine.planos.model.TabelaProcedimento;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ProcedimentoResponse {

    private Long id;
    private Long planoId;
    private String codigoTuss;
    private String descricao;
    private BigDecimal valor;
    private boolean requerAutorizacao;
    private boolean ativo;

    public static ProcedimentoResponse fromEntity(TabelaProcedimento p) {
        ProcedimentoResponse r = new ProcedimentoResponse();
        r.setId(p.getId());
        r.setPlanoId(p.getPlano().getId());
        r.setCodigoTuss(p.getCodigoTuss());
        r.setDescricao(p.getDescricao());
        r.setValor(p.getValor());
        r.setRequerAutorizacao(p.isRequerAutorizacao());
        r.setAtivo(p.isAtivo());
        return r;
    }
}
