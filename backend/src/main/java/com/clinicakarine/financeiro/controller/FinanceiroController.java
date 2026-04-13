package com.clinicakarine.financeiro.controller;

import com.clinicakarine.core.model.User;
import com.clinicakarine.financeiro.dto.DashboardResponse;
import com.clinicakarine.financeiro.dto.LancamentoRequest;
import com.clinicakarine.financeiro.dto.LancamentoResponse;
import com.clinicakarine.financeiro.service.FinanceiroService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/financeiro")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class FinanceiroController {

    private final FinanceiroService financeiroService;

    @GetMapping("/lancamentos")
    public List<LancamentoResponse> listar() {
        return financeiroService.listarTodos();
    }

    @GetMapping("/lancamentos/{id}")
    public LancamentoResponse buscar(@PathVariable Long id) {
        return financeiroService.buscarPorId(id);
    }

    @PostMapping("/lancamentos")
    @ResponseStatus(HttpStatus.CREATED)
    public LancamentoResponse criar(
            @Valid @RequestBody LancamentoRequest req,
            @AuthenticationPrincipal User currentUser) {
        return financeiroService.criar(req, currentUser);
    }

    @PutMapping("/lancamentos/{id}/pagar")
    public LancamentoResponse marcarComoPago(@PathVariable Long id) {
        return financeiroService.marcarComoPago(id);
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard(
            @RequestParam int mes,
            @RequestParam int ano) {
        return financeiroService.dashboard(mes, ano);
    }
}
