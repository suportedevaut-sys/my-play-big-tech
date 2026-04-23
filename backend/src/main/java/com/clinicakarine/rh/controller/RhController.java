package com.clinicakarine.rh.controller;

import com.clinicakarine.rh.dto.ColaboradorRequest;
import com.clinicakarine.rh.dto.ColaboradorResponse;
import com.clinicakarine.rh.dto.HistoricoSalarialResponse;
import com.clinicakarine.rh.service.RhService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rh/colaboradores")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'FINANCEIRO')")
public class RhController {

    private final RhService rhService;

    @GetMapping
    public List<ColaboradorResponse> listar(
            @RequestParam(defaultValue = "true") boolean apenasAtivos,
            @RequestParam(required = false) String setor) {
        return rhService.listar(apenasAtivos, setor);
    }

    @GetMapping("/{id}")
    public ColaboradorResponse buscar(@PathVariable Long id) {
        return rhService.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ColaboradorResponse admitir(@Valid @RequestBody ColaboradorRequest req) {
        return rhService.admitir(req);
    }

    @PutMapping("/{id}")
    public ColaboradorResponse atualizar(@PathVariable Long id, @RequestBody ColaboradorRequest req) {
        return rhService.atualizar(id, req);
    }

    @PutMapping("/{id}/demitir")
    public ColaboradorResponse demitir(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        LocalDate dataDemissao = null;
        if (body != null && body.containsKey("dataDemissao")) {
            dataDemissao = LocalDate.parse(body.get("dataDemissao"));
        }
        return rhService.demitir(id, dataDemissao);
    }

    @PutMapping("/{id}/reativar")
    public ColaboradorResponse reativar(@PathVariable Long id) {
        return rhService.reativar(id);
    }

    @GetMapping("/{id}/historico-salarial")
    public List<HistoricoSalarialResponse> historicoSalarial(@PathVariable Long id) {
        return rhService.historicoSalarial(id);
    }
}
