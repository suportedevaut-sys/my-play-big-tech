package com.clinicakarine.glosas.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ContestarGlosaRequest {

    @NotBlank
    private String justificativa;
}
