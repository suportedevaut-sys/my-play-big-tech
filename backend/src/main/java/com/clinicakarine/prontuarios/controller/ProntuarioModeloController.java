package com.clinicakarine.prontuarios.controller;

import com.clinicakarine.prontuarios.dto.ProntuarioModeloRequest;
import com.clinicakarine.prontuarios.dto.ProntuarioModeloResponse;
import com.clinicakarine.prontuarios.service.ProntuarioModeloService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/prontuarios/modelos")
@RequiredArgsConstructor
public class ProntuarioModeloController {

    private final ProntuarioModeloService modeloService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public List<ProntuarioModeloResponse> listar() {
        return modeloService.listar();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public ProntuarioModeloResponse buscarPorId(@PathVariable Long id) {
        return modeloService.buscarPorId(id);
    }

    @GetMapping("/especialidade/{especialidadeId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public ProntuarioModeloResponse buscarPorEspecialidade(@PathVariable Long especialidadeId) {
        return modeloService.buscarPorEspecialidade(especialidadeId);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ProntuarioModeloResponse> criar(@Valid @RequestBody ProntuarioModeloRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(modeloService.criar(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProntuarioModeloResponse atualizar(@PathVariable Long id,
                                              @Valid @RequestBody ProntuarioModeloRequest request) {
        return modeloService.atualizar(id, request);
    }
}
