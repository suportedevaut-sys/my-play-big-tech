package com.clinicakarine.assistente.controller;

import com.clinicakarine.assistente.dto.ChatRequest;
import com.clinicakarine.assistente.dto.ChatResponse;
import com.clinicakarine.assistente.service.AssistenteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/assistente")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class AssistenteController {

    private final AssistenteService assistenteService;

    @PostMapping("/chat")
    public ChatResponse chat(@Valid @RequestBody ChatRequest request) {
        return assistenteService.processar(request);
    }
}
