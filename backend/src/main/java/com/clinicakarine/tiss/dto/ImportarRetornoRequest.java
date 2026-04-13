package com.clinicakarine.tiss.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ImportarRetornoRequest {

    @NotNull
    private BigDecimal totalPago;

    @NotNull
    private BigDecimal totalGlosado;
}
