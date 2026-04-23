package com.clinicakarine.atendimentos.controller;

import com.clinicakarine.atendimentos.dto.AtendimentoRequest;
import com.clinicakarine.atendimentos.dto.AtendimentoResponse;
import com.clinicakarine.atendimentos.dto.PagamentoParticularRequest;
import com.clinicakarine.atendimentos.dto.ResumoAgendaDia;
import com.clinicakarine.atendimentos.dto.SlotDisponivel;
import com.clinicakarine.atendimentos.service.AtendimentoService;
import com.clinicakarine.core.model.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/atendimentos")
@RequiredArgsConstructor
public class AtendimentoController {

    private final AtendimentoService atendimentoService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO', 'TERAPEUTA')")
    public List<AtendimentoResponse> listar() {
        return atendimentoService.listarTodos();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO', 'RECEPCAO', 'TERAPEUTA')")
    public AtendimentoResponse buscar(@PathVariable Long id) {
        return atendimentoService.buscarPorId(id);
    }

    @GetMapping("/hoje")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'TERAPEUTA')")
    public List<AtendimentoResponse> agendaHoje() {
        return atendimentoService.agendaHoje();
    }

    @GetMapping("/agenda")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'TERAPEUTA')")
    public List<AtendimentoResponse> agendaDia(@RequestParam String data) {
        return atendimentoService.agendaDia(LocalDate.parse(data));
    }

    @GetMapping("/agenda/resumo")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'TERAPEUTA')")
    public List<ResumoAgendaDia> resumoMes(@RequestParam int mes, @RequestParam int ano) {
        return atendimentoService.resumoMes(mes, ano);
    }

    @GetMapping("/disponibilidade")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'BOT')")
    public List<SlotDisponivel> disponibilidade(
            @RequestParam Long terapeutaId,
            @RequestParam String data) {
        return atendimentoService.disponibilidade(terapeutaId, LocalDate.parse(data));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'BOT')")
    public AtendimentoResponse criar(
            @Valid @RequestBody AtendimentoRequest req,
            @AuthenticationPrincipal User currentUser) {
        return atendimentoService.criar(req, currentUser);
    }

    @PutMapping("/{id}/cancelar")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'BOT')")
    public AtendimentoResponse cancelar(@PathVariable Long id) {
        return atendimentoService.cancelar(id);
    }

    @GetMapping("/paciente/{pacienteId}/futuros")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO', 'TERAPEUTA', 'BOT')")
    public List<AtendimentoResponse> futurosDoPaciente(@PathVariable Long pacienteId) {
        return atendimentoService.futurosDoPaciente(pacienteId);
    }

    @PutMapping("/{id}/confirmar")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO')")
    public AtendimentoResponse confirmar(@PathVariable Long id) {
        return atendimentoService.confirmar(id);
    }

    @PutMapping("/{id}/realizar")
    @PreAuthorize("hasAnyRole('ADMIN', 'TERAPEUTA')")
    public AtendimentoResponse realizar(@PathVariable Long id) {
        return atendimentoService.realizar(id);
    }

    @PutMapping("/{id}/pagar")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCAO')")
    public AtendimentoResponse cobrarParticular(
            @PathVariable Long id,
            @Valid @RequestBody PagamentoParticularRequest req,
            @AuthenticationPrincipal User currentUser) {
        return atendimentoService.cobrarParticular(id, req, currentUser);
    }
}
