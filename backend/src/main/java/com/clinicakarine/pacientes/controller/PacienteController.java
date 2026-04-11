package com.clinicakarine.pacientes.controller;

import com.clinicakarine.pacientes.dto.*;
import com.clinicakarine.pacientes.service.PacienteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pacientes")
@RequiredArgsConstructor
public class PacienteController {

    private final PacienteService pacienteService;

    @GetMapping
    public List<PacienteResponse> listar(@RequestParam(required = false) String nome) {
        if (nome != null && !nome.isBlank()) {
            return pacienteService.buscarPorNome(nome);
        }
        return pacienteService.listarTodos();
    }

    @GetMapping("/{id}")
    public PacienteResponse buscar(@PathVariable Long id) {
        return pacienteService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PacienteResponse criar(@Valid @RequestBody PacienteRequest req) {
        return pacienteService.criar(req);
    }

    @PutMapping("/{id}")
    public PacienteResponse atualizar(@PathVariable Long id, @Valid @RequestBody PacienteRequest req) {
        return pacienteService.atualizar(id, req);
    }

    @GetMapping("/{id}/validar")
    public ValidacaoResponse validar(@PathVariable Long id) {
        return pacienteService.validar(id);
    }

    @PostMapping("/{id}/planos")
    @ResponseStatus(HttpStatus.CREATED)
    public PacientePlanoResponse vincularPlano(
            @PathVariable Long id,
            @Valid @RequestBody PacientePlanoRequest req) {
        return pacienteService.vincularPlano(id, req);
    }
}
