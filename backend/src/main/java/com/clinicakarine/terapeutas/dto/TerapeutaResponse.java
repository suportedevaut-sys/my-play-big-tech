package com.clinicakarine.terapeutas.dto;

import com.clinicakarine.terapeutas.model.DadosBancarios;
import com.clinicakarine.terapeutas.model.Terapeuta;
import lombok.Data;

import java.math.BigDecimal;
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
    private String tipoContrato;
    private BigDecimal valorPorSessao;
    private String dataPagamento;
    private boolean ativo;
    private LocalDateTime createdAt;
    private DadosBancariosResponse dadosBancarios;
    private List<String> especialidades;

    @Data
    public static class DadosBancariosResponse {
        private Long id;
        private String banco;
        private String agencia;
        private String conta;
        private String tipoConta;
        private String pix;

        public static DadosBancariosResponse fromEntity(DadosBancarios db) {
            if (db == null) return null;
            DadosBancariosResponse r = new DadosBancariosResponse();
            r.setId(db.getId());
            r.setBanco(db.getBanco());
            r.setAgencia(db.getAgencia());
            r.setConta(db.getConta());
            r.setTipoConta(db.getTipoConta() != null ? db.getTipoConta().name() : null);
            r.setPix(db.getPix());
            return r;
        }
    }

    public static TerapeutaResponse fromEntity(Terapeuta t) {
        TerapeutaResponse r = new TerapeutaResponse();
        r.setId(t.getId());
        r.setNome(t.getNome());
        r.setCpf(t.getCpf());
        r.setRegistroConselho(t.getRegistroConselho());
        r.setTelefone(t.getTelefone());
        r.setEmail(t.getEmail());
        r.setTipoContrato(t.getTipoContrato().name());
        r.setValorPorSessao(t.getValorPorSessao());
        r.setDataPagamento(t.getDataPagamento().name());
        r.setAtivo(t.isAtivo());
        r.setCreatedAt(t.getCreatedAt());
        r.setDadosBancarios(DadosBancariosResponse.fromEntity(t.getDadosBancarios()));
        if (t.getEspecialidades() != null) {
            r.setEspecialidades(t.getEspecialidades().stream()
                .map(e -> e.getNome())
                .sorted()
                .toList());
        }
        return r;
    }
}
