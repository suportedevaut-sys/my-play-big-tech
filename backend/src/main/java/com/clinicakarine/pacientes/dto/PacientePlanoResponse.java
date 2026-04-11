package com.clinicakarine.pacientes.dto;

import com.clinicakarine.pacientes.model.PacientePlano;
import lombok.Data;

import java.time.LocalDate;

@Data
public class PacientePlanoResponse {

    private Long id;
    private Long planoSaudeId;
    private String planoSaudeNome;
    private String numeroCarteirinha;
    private LocalDate validadeCarteirinha;
    private boolean planoPrincipal;
    private boolean carteirinhaValida;

    public static PacientePlanoResponse fromEntity(PacientePlano pp) {
        PacientePlanoResponse r = new PacientePlanoResponse();
        r.setId(pp.getId());
        r.setPlanoSaudeId(pp.getPlanoSaude().getId());
        r.setPlanoSaudeNome(pp.getPlanoSaude().getNome());
        r.setNumeroCarteirinha(pp.getNumeroCarteirinha());
        r.setValidadeCarteirinha(pp.getValidadeCarteirinha());
        r.setPlanoPrincipal(pp.isPlanoPrincipal());
        r.setCarteirinhaValida(pp.isCarteirinhaValida());
        return r;
    }
}
