package com.clinicakarine.atendimentos.controller;

import com.clinicakarine.atendimentos.dto.AtendimentoRequest;
import com.clinicakarine.atendimentos.dto.AtendimentoResponse;
import com.clinicakarine.atendimentos.service.AtendimentoService;
import com.clinicakarine.core.model.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/atendimentos")
@RequiredArgsConstructor
public class AtendimentoController {

    private final AtendimentoService atendimentoService;

    @GetMapping
    public List<AtendimentoResponse> listar() {
        return atendimentoService.listarTodos();
    }

    @GetMapping("/{id}")
    public AtendimentoResponse buscar(@PathVariable Long id) {
        return atendimentoService.buscarPorId(id);
    }

    @GetMapping("/hoje")
    public List<AtendimentoResponse> agendaHoje() {
        return atendimentoService.agendaHoje();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AtendimentoResponse criar(
            @Valid @RequestBody AtendimentoRequest req,
            @AuthenticationPrincipal User currentUser) {
        return atendimentoService.criar(req, currentUser);
    }

    @PutMapping("/{id}/confirmar")
    public AtendimentoResponse confirmar(@PathVariable Long id) {
        return atendimentoService.confirmar(id);
    }

    @PutMapping("/{id}/realizar")
    public AtendimentoResponse realizar(@PathVariable Long id) {
        return atendimentoService.realizar(id);
    }
}
