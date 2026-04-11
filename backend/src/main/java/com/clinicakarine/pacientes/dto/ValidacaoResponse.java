package com.clinicakarine.pacientes.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class ValidacaoResponse {

    private boolean liberado;
    private List<String> erros;
}
