package com.clinicakarine.atendimentos.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDate;

@Data
@AllArgsConstructor
public class ResumoAgendaDia {
    private LocalDate data;
    private long total;
}
