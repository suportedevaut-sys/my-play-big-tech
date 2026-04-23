package com.clinicakarine.terapeutas.controller;

import com.clinicakarine.terapeutas.dto.TerapeutaRequest;
import com.clinicakarine.terapeutas.dto.TerapeutaResponse;
import com.clinicakarine.terapeutas.service.TerapeutaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/terapeutas")
@RequiredArgsConstructor
public class TerapeutaController {

    private final TerapeutaService terapeutaService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO', 'BOT')")
    public List<TerapeutaResponse> listar() {
        return terapeutaService.listarTodos();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO', 'BOT')")
    public TerapeutaResponse buscar(@PathVariable Long id) {
        return terapeutaService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public TerapeutaResponse criar(@Valid @RequestBody TerapeutaRequest req) {
        return terapeutaService.criar(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TerapeutaResponse atualizar(@PathVariable Long id, @Valid @RequestBody TerapeutaRequest req) {
        return terapeutaService.atualizar(id, req);
    }
}
