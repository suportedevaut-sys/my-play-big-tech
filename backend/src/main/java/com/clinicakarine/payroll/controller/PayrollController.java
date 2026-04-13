package com.clinicakarine.payroll.controller;

import com.clinicakarine.payroll.dto.FolhaResponse;
import com.clinicakarine.payroll.service.PayrollService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payroll")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class PayrollController {

    private final PayrollService payrollService;

    @GetMapping("/{competencia}")
    public List<FolhaResponse> listar(@PathVariable String competencia) {
        return payrollService.listarPorCompetencia(competencia);
    }

    @PostMapping("/{competencia}/calcular")
    public List<FolhaResponse> calcular(@PathVariable String competencia) {
        return payrollService.calcular(competencia);
    }

    @PutMapping("/{id}/conferir")
    public FolhaResponse conferir(@PathVariable Long id) {
        return payrollService.conferir(id);
    }

    @PutMapping("/{id}/pagar")
    public FolhaResponse pagar(@PathVariable Long id) {
        return payrollService.pagar(id);
    }
}
