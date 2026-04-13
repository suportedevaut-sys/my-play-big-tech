package com.clinicakarine.glosas.controller;

import com.clinicakarine.glosas.dto.ContestarGlosaRequest;
import com.clinicakarine.glosas.dto.GlosaDashboardResponse;
import com.clinicakarine.glosas.dto.GlosaResponse;
import com.clinicakarine.glosas.service.GlosaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/glosas")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class GlosaController {

    private final GlosaService glosaService;

    @GetMapping
    public List<GlosaResponse> listar(@RequestParam(required = false) String status) {
        if (status != null) {
            return glosaService.listarPorStatus(status);
        }
        return glosaService.listarTodas();
    }

    @GetMapping("/dashboard")
    public GlosaDashboardResponse dashboard() {
        return glosaService.dashboard();
    }

    @PutMapping("/{id}/contestar")
    public GlosaResponse contestar(
            @PathVariable Long id,
            @Valid @RequestBody ContestarGlosaRequest req) {
        return glosaService.contestar(id, req.getJustificativa());
    }

    @PutMapping("/{id}/aceitar")
    public GlosaResponse aceitar(@PathVariable Long id) {
        return glosaService.aceitar(id);
    }

    @PutMapping("/{id}/reverter")
    public GlosaResponse reverter(@PathVariable Long id) {
        return glosaService.reverter(id);
    }
}
