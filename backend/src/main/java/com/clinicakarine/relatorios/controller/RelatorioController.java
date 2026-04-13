package com.clinicakarine.relatorios.controller;

import com.clinicakarine.relatorios.dto.*;
import com.clinicakarine.relatorios.service.ExportService;
import com.clinicakarine.relatorios.service.RelatorioService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/relatorios")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class RelatorioController {

    private final RelatorioService relatorioService;
    private final ExportService exportService;

    // --- Financeiro ---

    @GetMapping("/financeiro")
    public ResponseEntity<?> relatorioFinanceiro(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            @RequestParam(defaultValue = "json") String formato) throws IOException {

        RelatorioFinanceiroResponse rel = relatorioService.relatorioFinanceiro(inicio, fim);

        return switch (formato.toLowerCase()) {
            case "pdf" -> buildPdfResponse(exportService.financeiroPdf(rel), "financeiro");
            case "xlsx" -> buildExcelResponse(exportService.financeiroExcel(rel), "financeiro");
            default -> ResponseEntity.ok(rel);
        };
    }

    // --- Terapeutas ---

    @GetMapping("/terapeutas")
    public ResponseEntity<?> relatorioTerapeutas(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            @RequestParam(defaultValue = "json") String formato) throws IOException {

        RelatorioTerapeutaResponse rel = relatorioService.relatorioTerapeutas(inicio, fim);

        return switch (formato.toLowerCase()) {
            case "pdf" -> buildPdfResponse(exportService.terapeutasPdf(rel), "terapeutas");
            case "xlsx" -> buildExcelResponse(exportService.terapeutasExcel(rel), "terapeutas");
            default -> ResponseEntity.ok(rel);
        };
    }

    // --- Planos ---

    @GetMapping("/planos")
    public ResponseEntity<?> relatorioPlanos(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            @RequestParam(defaultValue = "json") String formato) throws IOException {

        RelatorioPlanoResponse rel = relatorioService.relatorioPlanos(inicio, fim);

        return switch (formato.toLowerCase()) {
            case "pdf" -> buildPdfResponse(exportService.planosPdf(rel), "planos");
            case "xlsx" -> buildExcelResponse(exportService.planosExcel(rel), "planos");
            default -> ResponseEntity.ok(rel);
        };
    }

    // --- Inadimplentes ---

    @GetMapping("/inadimplentes")
    public ResponseEntity<?> relatorioInadimplentes(
            @RequestParam(defaultValue = "json") String formato) throws IOException {

        RelatorioInadimplentesResponse rel = relatorioService.relatorioInadimplentes();

        return switch (formato.toLowerCase()) {
            case "pdf" -> buildPdfResponse(exportService.inadimPdf(rel), "inadimplentes");
            case "xlsx" -> buildExcelResponse(exportService.inadimExcel(rel), "inadimplentes");
            default -> ResponseEntity.ok(rel);
        };
    }

    // --- Helpers ---

    private ResponseEntity<byte[]> buildPdfResponse(byte[] bytes, String nome) {
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=relatorio-" + nome + ".pdf")
            .contentType(MediaType.APPLICATION_PDF)
            .body(bytes);
    }

    private ResponseEntity<byte[]> buildExcelResponse(byte[] bytes, String nome) {
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=relatorio-" + nome + ".xlsx")
            .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .body(bytes);
    }
}
