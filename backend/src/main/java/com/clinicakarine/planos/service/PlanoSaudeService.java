package com.clinicakarine.planos.service;

import com.clinicakarine.planos.dto.*;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.model.TabelaProcedimento;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.planos.repository.TabelaProcedimentoRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PlanoSaudeService {

    private final PlanoSaudeRepository planoRepository;
    private final TabelaProcedimentoRepository procedimentoRepository;

    public List<PlanoSaudeResponse> listarTodos() {
        return planoRepository.findAll().stream()
            .map(PlanoSaudeResponse::fromEntity)
            .toList();
    }

    public PlanoSaudeResponse buscarPorId(Long id) {
        return PlanoSaudeResponse.fromEntity(findOrThrow(id));
    }

    @Transactional
    public PlanoSaudeResponse criar(PlanoSaudeRequest req) {
        PlanoSaude p = PlanoSaude.builder()
            .nome(req.getNome())
            .codigoOperadoraAns(req.getCodigoOperadoraAns())
            .tipo(req.getTipo() != null ? PlanoSaude.Tipo.valueOf(req.getTipo()) : PlanoSaude.Tipo.COOPERATIVA)
            .prazoFaturamentoDia(req.getPrazoFaturamentoDia())
            .prazoPagamentoDias(req.getPrazoPagamentoDias())
            .portalUrl(req.getPortalUrl())
            .contatoNome(req.getContatoNome())
            .contatoTelefone(req.getContatoTelefone())
            .contatoEmail(req.getContatoEmail())
            .build();
        return PlanoSaudeResponse.fromEntity(planoRepository.save(p));
    }

    @Transactional
    public PlanoSaudeResponse atualizar(Long id, PlanoSaudeRequest req) {
        PlanoSaude p = findOrThrow(id);
        p.setNome(req.getNome());
        p.setCodigoOperadoraAns(req.getCodigoOperadoraAns());
        p.setPrazoFaturamentoDia(req.getPrazoFaturamentoDia());
        p.setPrazoPagamentoDias(req.getPrazoPagamentoDias());
        p.setPortalUrl(req.getPortalUrl());
        p.setContatoNome(req.getContatoNome());
        p.setContatoTelefone(req.getContatoTelefone());
        p.setContatoEmail(req.getContatoEmail());
        return PlanoSaudeResponse.fromEntity(planoRepository.save(p));
    }

    public List<ProcedimentoResponse> listarProcedimentos(Long planoId) {
        return procedimentoRepository.findByPlanoId(planoId).stream()
            .map(ProcedimentoResponse::fromEntity)
            .toList();
    }

    @Transactional
    public ProcedimentoResponse criarProcedimento(ProcedimentoRequest req) {
        PlanoSaude plano = findOrThrow(req.getPlanoId());
        TabelaProcedimento proc = TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss(req.getCodigoTuss())
            .descricao(req.getDescricao())
            .valor(req.getValor())
            .requerAutorizacao(req.isRequerAutorizacao())
            .build();
        return ProcedimentoResponse.fromEntity(procedimentoRepository.save(proc));
    }

    private PlanoSaude findOrThrow(Long id) {
        return planoRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Plano não encontrado"));
    }
}
