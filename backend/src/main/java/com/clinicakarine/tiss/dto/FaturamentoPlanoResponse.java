package com.clinicakarine.tiss.dto;

import com.clinicakarine.tiss.model.FaturamentoPlano;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class FaturamentoPlanoResponse {

    private Long id;
    private Long planoId;
    private String planoNome;
    private String competencia;
    private BigDecimal totalFaturado;
    private BigDecimal totalPago;
    private BigDecimal totalGlosado;
    private LocalDate dataEnvio;
    private LocalDate dataVencimento;
    private LocalDate dataPagamento;
    private String status;

    public static FaturamentoPlanoResponse fromEntity(FaturamentoPlano f) {
        FaturamentoPlanoResponse r = new FaturamentoPlanoResponse();
        r.setId(f.getId());
        r.setPlanoId(f.getPlano().getId());
        r.setPlanoNome(f.getPlano().getNome());
        r.setCompetencia(f.getCompetencia());
        r.setTotalFaturado(f.getTotalFaturado());
        r.setTotalPago(f.getTotalPago());
        r.setTotalGlosado(f.getTotalGlosado());
        r.setDataEnvio(f.getDataEnvio());
        r.setDataVencimento(f.getDataVencimento());
        r.setDataPagamento(f.getDataPagamento());
        r.setStatus(f.getStatus().name());
        return r;
    }
}
