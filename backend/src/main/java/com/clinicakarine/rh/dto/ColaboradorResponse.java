package com.clinicakarine.rh.dto;

import com.clinicakarine.rh.model.Colaborador;
import com.clinicakarine.rh.model.DadosBancarios;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class ColaboradorResponse {

    private Long id;
    private Long terapeutaId;
    private String terapeutaNome;
    private String terapeutaCpf;
    private String registroConselho;
    private String nome;
    private String cpf;
    private String cargo;
    private String setor;
    private String tipoContrato;
    private BigDecimal valorPorSessao;
    private BigDecimal salarioFixo;
    private Integer cargaHorariaSemanal;
    private LocalDate dataAdmissao;
    private LocalDate dataDemissao;
    private String dataPagamento;
    private String status;
    private String observacoes;
    private DadosBancariosResponse dadosBancarios;
    private LocalDateTime createdAt;

    @Data
    public static class DadosBancariosResponse {
        private String banco;
        private String agencia;
        private String conta;
        private String tipoConta;
        private String pix;
    }

    public static ColaboradorResponse fromEntity(Colaborador c) {
        ColaboradorResponse r = new ColaboradorResponse();
        r.setId(c.getId());
        if (c.getTerapeuta() != null) {
            r.setTerapeutaId(c.getTerapeuta().getId());
            r.setTerapeutaNome(c.getTerapeuta().getNome());
            r.setTerapeutaCpf(c.getTerapeuta().getCpf());
            r.setRegistroConselho(c.getTerapeuta().getRegistroConselho());
        }
        r.setNome(c.getNome() != null ? c.getNome() : (c.getTerapeuta() != null ? c.getTerapeuta().getNome() : null));
        r.setCpf(c.getCpf() != null ? c.getCpf() : (c.getTerapeuta() != null ? c.getTerapeuta().getCpf() : null));
        r.setCargo(c.getCargo());
        r.setSetor(c.getSetor() != null ? c.getSetor().name() : null);
        r.setTipoContrato(c.getTipoContrato().name());
        r.setValorPorSessao(c.getValorPorSessao());
        r.setSalarioFixo(c.getSalarioFixo());
        r.setCargaHorariaSemanal(c.getCargaHorariaSemanal());
        r.setDataAdmissao(c.getDataAdmissao());
        r.setDataDemissao(c.getDataDemissao());
        r.setDataPagamento(c.getDataPagamento().name());
        r.setStatus(c.getStatus().name());
        r.setObservacoes(c.getObservacoes());
        r.setCreatedAt(c.getCreatedAt());

        if (c.getDadosBancarios() != null) {
            DadosBancariosResponse db = new DadosBancariosResponse();
            db.setBanco(c.getDadosBancarios().getBanco());
            db.setAgencia(c.getDadosBancarios().getAgencia());
            db.setConta(c.getDadosBancarios().getConta());
            db.setTipoConta(c.getDadosBancarios().getTipoConta().name());
            db.setPix(c.getDadosBancarios().getPix());
            r.setDadosBancarios(db);
        }

        return r;
    }
}
