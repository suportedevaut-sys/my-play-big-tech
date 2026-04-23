package com.clinicakarine.pacientes.controller;

import com.clinicakarine.pacientes.dto.*;
import com.clinicakarine.pacientes.service.PacienteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pacientes")
@RequiredArgsConstructor
public class PacienteController {

    private final PacienteService pacienteService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO', 'TERAPEUTA')")
    public List<PacienteResponse> listar(@RequestParam(required = false) String nome) {
        if (nome != null && !nome.isBlank()) {
            return pacienteService.buscarPorNome(nome);
        }
        return pacienteService.listarTodos();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO', 'TERAPEUTA')")
    public PacienteResponse buscar(@PathVariable Long id) {
        return pacienteService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO')")
    public PacienteResponse criar(@Valid @RequestBody PacienteRequest req) {
        return pacienteService.criar(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO')")
    public PacienteResponse atualizar(@PathVariable Long id, @Valid @RequestBody PacienteRequest req) {
        return pacienteService.atualizar(id, req);
    }

    @GetMapping("/por-telefone/{telefone}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'BOT')")
    public List<PacienteResponse> buscarPorTelefone(@PathVariable String telefone) {
        return pacienteService.buscarPorTelefone(telefone);
    }

    @GetMapping("/{id}/validar")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO')")
    public ValidacaoResponse validar(@PathVariable Long id) {
        return pacienteService.validar(id);
    }

    @PostMapping("/{id}/planos")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO')")
    public PacientePlanoResponse vincularPlano(
            @PathVariable Long id,
            @Valid @RequestBody PacientePlanoRequest req) {
        return pacienteService.vincularPlano(id, req);
    }
}
