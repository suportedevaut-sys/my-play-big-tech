package com.clinicakarine.assistente.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
@AllArgsConstructor
public class ChatResponse {
    private String resposta;
    private List<Map<String, Object>> historico;
}
