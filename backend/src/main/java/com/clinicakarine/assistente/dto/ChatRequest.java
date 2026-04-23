package com.clinicakarine.assistente.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Data
public class ChatRequest {
    @NotBlank
    private String mensagem;
    private List<Map<String, Object>> historico = new ArrayList<>();
}
