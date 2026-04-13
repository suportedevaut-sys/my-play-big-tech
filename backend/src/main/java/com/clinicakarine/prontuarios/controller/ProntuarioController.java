package com.clinicakarine.prontuarios.controller;

import com.clinicakarine.prontuarios.dto.*;
import com.clinicakarine.prontuarios.model.Prontuario;
import com.clinicakarine.prontuarios.service.ProntuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/prontuarios")
@RequiredArgsConstructor
public class ProntuarioController {

    private final ProntuarioService prontuarioService;

    @GetMapping("/paciente/{pacienteId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public List<ProntuarioResponse> listarPorPaciente(@PathVariable Long pacienteId) {
        return prontuarioService.listarPorPaciente(pacienteId);
    }

    @GetMapping("/terapeuta/{terapeutaId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public List<ProntuarioResponse> listarPorTerapeuta(@PathVariable Long terapeutaId) {
        return prontuarioService.listarPorTerapeuta(terapeutaId);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public ProntuarioResponse buscarPorId(@PathVariable Long id) {
        return prontuarioService.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public ResponseEntity<ProntuarioResponse> abrir(@Valid @RequestBody ProntuarioRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(prontuarioService.abrir(request));
    }

    @PutMapping("/{id}/fechar")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public ProntuarioResponse fechar(@PathVariable Long id,
                                     @RequestParam Prontuario.Status status) {
        return prontuarioService.fechar(id, status);
    }

    @GetMapping("/{id}/evolucoes")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public List<EvolucaoResponse> listarEvolucoes(@PathVariable Long id) {
        return prontuarioService.listarEvolucoes(id);
    }

    @PostMapping("/{id}/evolucoes")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public ResponseEntity<EvolucaoResponse> registrarEvolucao(@PathVariable Long id,
                                                               @Valid @RequestBody EvolucaoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(prontuarioService.registrarEvolucao(id, request));
    }
}
