package com.clinicakarine.planos.controller;

import com.clinicakarine.planos.dto.*;
import com.clinicakarine.planos.service.PlanoSaudeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/planos")
@RequiredArgsConstructor
public class PlanoSaudeController {

    private final PlanoSaudeService planoService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO')")
    public List<PlanoSaudeResponse> listar() {
        return planoService.listarTodos();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO')")
    public PlanoSaudeResponse buscar(@PathVariable Long id) {
        return planoService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public PlanoSaudeResponse criar(@Valid @RequestBody PlanoSaudeRequest req) {
        return planoService.criar(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public PlanoSaudeResponse atualizar(@PathVariable Long id, @Valid @RequestBody PlanoSaudeRequest req) {
        return planoService.atualizar(id, req);
    }

    @GetMapping("/{id}/procedimentos")
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO')")
    public List<ProcedimentoResponse> listarProcedimentos(@PathVariable Long id) {
        return planoService.listarProcedimentos(id);
    }

    @PostMapping("/procedimentos")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public ProcedimentoResponse criarProcedimento(@Valid @RequestBody ProcedimentoRequest req) {
        return planoService.criarProcedimento(req);
    }
}
