package com.clinicakarine.glosas.dto;

import com.clinicakarine.glosas.model.Glosa;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class GlosaResponse {

    private Long id;
    private Long guiaId;
    private String numeroGuia;
    private String pacienteNome;
    private String planoNome;
    private String procedimentoDescricao;
    private String codigoGlosa;
    private String motivo;
    private BigDecimal valorGlosado;
    private String status;
    private String justificativaContestacao;
    private LocalDate dataContestacao;
    private LocalDate dataResolucao;
    private LocalDateTime createdAt;

    public static GlosaResponse fromEntity(Glosa g) {
        GlosaResponse r = new GlosaResponse();
        r.setId(g.getId());
        r.setGuiaId(g.getGuia().getId());
        r.setNumeroGuia(g.getGuia().getNumeroGuia());
        r.setPacienteNome(g.getGuia().getAtendimento().getPaciente().getNome());
        r.setPlanoNome(g.getGuia().getPacientePlano().getPlanoSaude().getNome());
        r.setProcedimentoDescricao(g.getGuia().getProcedimento().getDescricao());
        r.setCodigoGlosa(g.getCodigoGlosa());
        r.setMotivo(g.getMotivo());
        r.setValorGlosado(g.getValorGlosado());
        r.setStatus(g.getStatus().name());
        r.setJustificativaContestacao(g.getJustificativaContestacao());
        r.setDataContestacao(g.getDataContestacao());
        r.setDataResolucao(g.getDataResolucao());
        r.setCreatedAt(g.getCreatedAt());
        return r;
    }
}
