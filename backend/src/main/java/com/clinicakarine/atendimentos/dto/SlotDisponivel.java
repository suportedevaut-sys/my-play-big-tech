package com.clinicakarine.atendimentos.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class SlotDisponivel {
    private LocalDateTime inicio;
    private String label;
}
