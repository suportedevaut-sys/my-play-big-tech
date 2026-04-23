package com.clinicakarine.payroll.dto;

import com.clinicakarine.payroll.model.FolhaPagamento;
import com.clinicakarine.rh.model.Colaborador;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class FolhaResponse {

    private Long id;
    private Long colaboradorId;
    private Long terapeutaId;
    private String terapeutaNome;
    private String nome;
    private String cargo;
    private String setor;
    private String tipoContrato;
    private String pix;
    private String competencia;
    private int totalAtendimentos;
    private BigDecimal valorPorSessao;
    private BigDecimal salarioFixo;
    private BigDecimal valorBruto;
    private BigDecimal descontoInss;
    private BigDecimal descontoIrrf;
    private BigDecimal totalAdiantamentos;
    private BigDecimal outrosDescontos;
    private BigDecimal valorLiquido;
    private LocalDate dataPagamento;
    private String status;
    private LocalDateTime calculadoEm;

    public static FolhaResponse fromEntity(FolhaPagamento f) {
        FolhaResponse r = new FolhaResponse();
        Colaborador c = f.getColaborador();
        r.setId(f.getId());
        r.setColaboradorId(c.getId());
        if (c.getTerapeuta() != null) {
            r.setTerapeutaId(c.getTerapeuta().getId());
            r.setTerapeutaNome(c.getTerapeuta().getNome());
        }
        r.setNome(c.getNome() != null ? c.getNome() : (c.getTerapeuta() != null ? c.getTerapeuta().getNome() : null));
        r.setCargo(c.getCargo());
        r.setSetor(c.getSetor() != null ? c.getSetor().name() : null);
        r.setTipoContrato(c.getTipoContrato().name());
        var db = c.getDadosBancarios();
        r.setPix(db != null ? db.getPix() : null);
        r.setCompetencia(f.getCompetencia());
        r.setTotalAtendimentos(f.getTotalAtendimentos());
        r.setValorPorSessao(f.getValorPorSessao());
        r.setSalarioFixo(c.getSalarioFixo());
        r.setValorBruto(f.getValorBruto());
        r.setDescontoInss(f.getDescontoInss());
        r.setDescontoIrrf(f.getDescontoIrrf());
        r.setTotalAdiantamentos(f.getTotalAdiantamentos());
        r.setOutrosDescontos(f.getOutrosDescontos());
        r.setValorLiquido(f.getValorLiquido());
        r.setDataPagamento(f.getDataPagamento());
        r.setStatus(f.getStatus().name());
        r.setCalculadoEm(f.getCalculadoEm());
        return r;
    }
}
