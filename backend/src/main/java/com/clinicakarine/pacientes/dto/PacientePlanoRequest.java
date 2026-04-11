package com.clinicakarine.pacientes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class PacientePlanoRequest {

    @NotNull
    private Long planoSaudeId;

    @NotBlank
    private String numeroCarteirinha;

    @NotNull
    private LocalDate validadeCarteirinha;

    private boolean planoPrincipal = true;
}
