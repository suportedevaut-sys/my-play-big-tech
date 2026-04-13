package com.clinicakarine.glosas.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
public class GlosaDashboardResponse {

    private long totalPendentes;
    private long totalContestadas;
    private long totalAceitas;
    private long totalRevertidas;
    private BigDecimal valorPendente;
    private BigDecimal valorRecuperado;
}
