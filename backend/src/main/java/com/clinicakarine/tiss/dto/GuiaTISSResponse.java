package com.clinicakarine.tiss.dto;

import com.clinicakarine.tiss.model.GuiaTISS;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class GuiaTISSResponse {

    private Long id;
    private String numeroGuia;
    private String tipoGuia;
    private Long atendimentoId;
    private String pacienteNome;
    private String terapeutaNome;
    private Long pacientePlanoId;
    private String planoNome;
    private String numeroCarteirinha;
    private Long procedimentoId;
    private String procedimentoDescricao;
    private String procedimentoCodigo;
    private BigDecimal valorInformado;
    private BigDecimal valorPago;
    private BigDecimal valorGlosado;
    private String numeroAutorizacao;
    private Long loteId;
    private String status;
    private LocalDateTime createdAt;

    public static GuiaTISSResponse fromEntity(GuiaTISS g) {
        GuiaTISSResponse r = new GuiaTISSResponse();
        r.setId(g.getId());
        r.setNumeroGuia(g.getNumeroGuia());
        r.setTipoGuia(g.getTipoGuia().name());
        r.setAtendimentoId(g.getAtendimento().getId());
        r.setPacienteNome(g.getAtendimento().getPaciente().getNome());
        r.setTerapeutaNome(g.getAtendimento().getTerapeuta().getNome());
        r.setPacientePlanoId(g.getPacientePlano().getId());
        r.setPlanoNome(g.getPacientePlano().getPlanoSaude().getNome());
        r.setNumeroCarteirinha(g.getPacientePlano().getNumeroCarteirinha());
        r.setProcedimentoId(g.getProcedimento().getId());
        r.setProcedimentoDescricao(g.getProcedimento().getDescricao());
        r.setProcedimentoCodigo(g.getProcedimento().getCodigoTuss());
        r.setValorInformado(g.getValorInformado());
        r.setValorPago(g.getValorPago());
        r.setValorGlosado(g.getValorGlosado());
        r.setNumeroAutorizacao(g.getNumeroAutorizacao());
        r.setLoteId(g.getLote() != null ? g.getLote().getId() : null);
        r.setStatus(g.getStatus().name());
        r.setCreatedAt(g.getCreatedAt());
        return r;
    }
}
