package com.clinicakarine.alertas.controller;

import com.clinicakarine.alertas.dto.AlertaResponse;
import com.clinicakarine.alertas.service.AlertaService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/alertas")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class AlertaController {

    private final AlertaService alertaService;

    @GetMapping
    public List<AlertaResponse> listar(
            @RequestParam(defaultValue = "false") boolean apenasNaoLidas) {
        return alertaService.listar(apenasNaoLidas);
    }

    @GetMapping("/contagem")
    public Map<String, Long> contagem() {
        return Map.of("naoLidas", alertaService.contarNaoLidas());
    }

    @PutMapping("/{id}/lida")
    public AlertaResponse marcarLida(@PathVariable Long id) {
        return alertaService.marcarLida(id);
    }

    @PutMapping("/lidas")
    public void marcarTodasLidas() {
        alertaService.marcarTodasLidas();
    }
}
