package com.clinicakarine.payroll.dto;

import com.clinicakarine.payroll.model.FolhaPagamento;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class FolhaResponse {

    private Long id;
    private Long terapeutaId;
    private String terapeutaNome;
    private String terapeutaPix;
    private String competencia;
    private int totalAtendimentos;
    private BigDecimal valorPorSessao;
    private BigDecimal valorBruto;
    private BigDecimal totalAdiantamentos;
    private BigDecimal outrosDescontos;
    private BigDecimal valorLiquido;
    private LocalDate dataPagamento;
    private String status;
    private LocalDateTime calculadoEm;

    public static FolhaResponse fromEntity(FolhaPagamento f) {
        FolhaResponse r = new FolhaResponse();
        r.setId(f.getId());
        r.setTerapeutaId(f.getTerapeuta().getId());
        r.setTerapeutaNome(f.getTerapeuta().getNome());
        var db = f.getTerapeuta().getDadosBancarios();
        r.setTerapeutaPix(db != null ? db.getPix() : null);
        r.setCompetencia(f.getCompetencia());
        r.setTotalAtendimentos(f.getTotalAtendimentos());
        r.setValorPorSessao(f.getValorPorSessao());
        r.setValorBruto(f.getValorBruto());
        r.setTotalAdiantamentos(f.getTotalAdiantamentos());
        r.setOutrosDescontos(f.getOutrosDescontos());
        r.setValorLiquido(f.getValorLiquido());
        r.setDataPagamento(f.getDataPagamento());
        r.setStatus(f.getStatus().name());
        r.setCalculadoEm(f.getCalculadoEm());
        return r;
    }
}
