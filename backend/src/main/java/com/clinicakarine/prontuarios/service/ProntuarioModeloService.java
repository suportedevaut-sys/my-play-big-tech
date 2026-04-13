package com.clinicakarine.prontuarios.service;

import com.clinicakarine.prontuarios.dto.CampoModeloRequest;
import com.clinicakarine.prontuarios.dto.ProntuarioModeloRequest;
import com.clinicakarine.prontuarios.dto.ProntuarioModeloResponse;
import com.clinicakarine.prontuarios.model.CampoModelo;
import com.clinicakarine.prontuarios.model.ProntuarioModelo;
import com.clinicakarine.prontuarios.repository.ProntuarioModeloRepository;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProntuarioModeloService {

    private final ProntuarioModeloRepository modeloRepository;
    private final EspecialidadeRepository especialidadeRepository;

    @Transactional(readOnly = true)
    public List<ProntuarioModeloResponse> listar() {
        return modeloRepository.findAll().stream()
            .map(ProntuarioModeloResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public ProntuarioModeloResponse buscarPorId(Long id) {
        return ProntuarioModeloResponse.fromEntity(
            modeloRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Modelo nao encontrado")));
    }

    @Transactional(readOnly = true)
    public ProntuarioModeloResponse buscarPorEspecialidade(Long especialidadeId) {
        return ProntuarioModeloResponse.fromEntity(
            modeloRepository.findByEspecialidadeId(especialidadeId)
                .orElseThrow(() -> new EntityNotFoundException("Modelo nao encontrado para esta especialidade")));
    }

    @Transactional
    public ProntuarioModeloResponse criar(ProntuarioModeloRequest request) {
        Especialidade esp = especialidadeRepository.findById(request.getEspecialidadeId())
            .orElseThrow(() -> new EntityNotFoundException("Especialidade nao encontrada"));

        if (modeloRepository.existsByEspecialidadeId(esp.getId())) {
            throw new IllegalStateException("Ja existe um modelo para esta especialidade");
        }

        ProntuarioModelo modelo = ProntuarioModelo.builder()
            .nome(request.getNome())
            .especialidade(esp)
            .build();

        if (request.getCampos() != null) {
            for (CampoModeloRequest cr : request.getCampos()) {
                CampoModelo campo = CampoModelo.builder()
                    .modelo(modelo)
                    .nome(cr.getNome())
                    .label(cr.getLabel())
                    .tipo(cr.getTipo())
                    .obrigatorio(cr.isObrigatorio())
                    .ordem(cr.getOrdem())
                    .opcoes(cr.getOpcoes())
                    .build();
                modelo.getCampos().add(campo);
            }
        }

        return ProntuarioModeloResponse.fromEntity(modeloRepository.save(modelo));
    }

    @Transactional
    public ProntuarioModeloResponse atualizar(Long id, ProntuarioModeloRequest request) {
        ProntuarioModelo modelo = modeloRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Modelo nao encontrado"));

        modelo.setNome(request.getNome());

        modelo.getCampos().clear();
        if (request.getCampos() != null) {
            for (CampoModeloRequest cr : request.getCampos()) {
                CampoModelo campo = CampoModelo.builder()
                    .modelo(modelo)
                    .nome(cr.getNome())
                    .label(cr.getLabel())
                    .tipo(cr.getTipo())
                    .obrigatorio(cr.isObrigatorio())
                    .ordem(cr.getOrdem())
                    .opcoes(cr.getOpcoes())
                    .build();
                modelo.getCampos().add(campo);
            }
        }

        return ProntuarioModeloResponse.fromEntity(modeloRepository.save(modelo));
    }
}
