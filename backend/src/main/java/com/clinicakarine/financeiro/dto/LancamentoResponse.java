package com.clinicakarine.financeiro.dto;

import com.clinicakarine.financeiro.model.Lancamento;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class LancamentoResponse {

    private Long id;
    private String tipo;
    private Long categoriaId;
    private String categoriaNome;
    private String categoriaCor;
    private String descricao;
    private BigDecimal valor;
    private LocalDate dataVencimento;
    private LocalDate dataPagamento;
    private Long planoSaudeId;
    private String planoSaudeNome;
    private Long terapeutaId;
    private String terapeutaNome;
    private Long pacienteId;
    private String pacienteNome;
    private String formaPagamento;
    private String status;
    private LocalDateTime createdAt;

    public static LancamentoResponse fromEntity(Lancamento l) {
        LancamentoResponse r = new LancamentoResponse();
        r.setId(l.getId());
        r.setTipo(l.getTipo().name());
        r.setCategoriaId(l.getCategoria().getId());
        r.setCategoriaNome(l.getCategoria().getNome());
        r.setCategoriaCor(l.getCategoria().getCor());
        r.setDescricao(l.getDescricao());
        r.setValor(l.getValor());
        r.setDataVencimento(l.getDataVencimento());
        r.setDataPagamento(l.getDataPagamento());
        r.setPlanoSaudeId(l.getPlanoSaude() != null ? l.getPlanoSaude().getId() : null);
        r.setPlanoSaudeNome(l.getPlanoSaude() != null ? l.getPlanoSaude().getNome() : null);
        r.setTerapeutaId(l.getTerapeuta() != null ? l.getTerapeuta().getId() : null);
        r.setTerapeutaNome(l.getTerapeuta() != null ? l.getTerapeuta().getNome() : null);
        r.setPacienteId(l.getPaciente() != null ? l.getPaciente().getId() : null);
        r.setPacienteNome(l.getPaciente() != null ? l.getPaciente().getNome() : null);
        r.setFormaPagamento(l.getFormaPagamento() != null ? l.getFormaPagamento().name() : null);
        r.setStatus(l.getStatus().name());
        r.setCreatedAt(l.getCreatedAt());
        return r;
    }
}
