package com.clinicakarine.alertas.dto;

import com.clinicakarine.alertas.model.Alerta;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AlertaResponse {

    private Long id;
    private String tipo;
    private String prioridade;
    private String titulo;
    private String mensagem;
    private Long entityId;
    private boolean lida;
    private LocalDateTime createdAt;

    public static AlertaResponse fromEntity(Alerta a) {
        AlertaResponse r = new AlertaResponse();
        r.setId(a.getId());
        r.setTipo(a.getTipo().name());
        r.setPrioridade(a.getPrioridade().name());
        r.setTitulo(a.getTitulo());
        r.setMensagem(a.getMensagem());
        r.setEntityId(a.getEntityId());
        r.setLida(a.isLida());
        r.setCreatedAt(a.getCreatedAt());
        return r;
    }
}
