package com.clinicakarine.tiss.controller;

import com.clinicakarine.tiss.dto.FaturamentoPlanoResponse;
import com.clinicakarine.tiss.dto.GuiaTISSResponse;
import com.clinicakarine.tiss.dto.ImportarRetornoRequest;
import com.clinicakarine.tiss.dto.LoteTISSResponse;
import com.clinicakarine.tiss.service.TissService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tiss")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class TissController {

    private final TissService tissService;

    // --- Guias ---

    @GetMapping("/guias/pendentes")
    public List<GuiaTISSResponse> guiasPendentes() {
        return tissService.listarGuiasPendentes();
    }

    // --- Lotes ---

    @PostMapping("/lotes/gerar")
    public LoteTISSResponse gerarLote(
            @RequestParam Long planoId,
            @RequestParam String competencia) {
        return tissService.gerarLote(planoId, competencia);
    }

    @GetMapping("/lotes/plano/{planoId}")
    public List<LoteTISSResponse> lotesPorPlano(@PathVariable Long planoId) {
        return tissService.listarLotesPorPlano(planoId);
    }

    @GetMapping("/lotes/{loteId}/xml")
    public ResponseEntity<String> downloadXml(@PathVariable Long loteId) {
        String xml = tissService.downloadXml(loteId);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=lote-" + loteId + ".xml")
            .contentType(MediaType.APPLICATION_XML)
            .body(xml);
    }

    // --- Faturamentos ---

    @GetMapping("/faturamentos/plano/{planoId}")
    public List<FaturamentoPlanoResponse> faturamentosPorPlano(@PathVariable Long planoId) {
        return tissService.listarFaturamentosPorPlano(planoId);
    }

    @PutMapping("/faturamentos/{id}/retorno")
    public FaturamentoPlanoResponse importarRetorno(
            @PathVariable Long id,
            @Valid @RequestBody ImportarRetornoRequest req) {
        return tissService.importarRetorno(id, req.getTotalPago(), req.getTotalGlosado());
    }
}
