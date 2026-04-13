package com.clinicakarine.prontuarios.service;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.prontuarios.dto.*;
import com.clinicakarine.prontuarios.model.Evolucao;
import com.clinicakarine.prontuarios.model.Prontuario;
import com.clinicakarine.prontuarios.model.ProntuarioModelo;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioModeloRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProntuarioService {

    private final ProntuarioRepository prontuarioRepository;
    private final ProntuarioModeloRepository modeloRepository;
    private final EvolucaoRepository evolucaoRepository;
    private final PacienteRepository pacienteRepository;
    private final TerapeutaRepository terapeutaRepository;
    private final EspecialidadeRepository especialidadeRepository;
    private final AtendimentoRepository atendimentoRepository;

    @Transactional(readOnly = true)
    public List<ProntuarioResponse> listarPorPaciente(Long pacienteId) {
        return prontuarioRepository.findByPacienteIdOrderByCreatedAtDesc(pacienteId).stream()
            .map(ProntuarioResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ProntuarioResponse> listarPorTerapeuta(Long terapeutaId) {
        return prontuarioRepository.findByTerapeutaIdOrderByCreatedAtDesc(terapeutaId).stream()
            .map(ProntuarioResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public ProntuarioResponse buscarPorId(Long id) {
        return ProntuarioResponse.fromEntity(
            prontuarioRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Prontuario nao encontrado")));
    }

    @Transactional
    public ProntuarioResponse abrir(ProntuarioRequest request) {
        Paciente paciente = pacienteRepository.findById(request.getPacienteId())
            .orElseThrow(() -> new EntityNotFoundException("Paciente nao encontrado"));

        Terapeuta terapeuta = terapeutaRepository.findById(request.getTerapeutaId())
            .orElseThrow(() -> new EntityNotFoundException("Terapeuta nao encontrado"));

        Especialidade especialidade = especialidadeRepository.findById(request.getEspecialidadeId())
            .orElseThrow(() -> new EntityNotFoundException("Especialidade nao encontrada"));

        prontuarioRepository.findByPacienteIdAndEspecialidadeIdAndStatus(
            paciente.getId(), especialidade.getId(), Prontuario.Status.ABERTO)
            .ifPresent(p -> {
                throw new IllegalStateException("Paciente ja possui prontuario aberto nesta especialidade");
            });

        ProntuarioModelo modelo = modeloRepository.findByEspecialidadeId(especialidade.getId())
            .orElse(null);

        Prontuario prontuario = Prontuario.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .especialidade(especialidade)
            .modelo(modelo)
            .avaliacaoInicial(request.getAvaliacaoInicial())
            .build();

        return ProntuarioResponse.fromEntity(prontuarioRepository.save(prontuario));
    }

    @Transactional
    public ProntuarioResponse fechar(Long id, Prontuario.Status novoStatus) {
        Prontuario prontuario = prontuarioRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Prontuario nao encontrado"));

        if (prontuario.getStatus() != Prontuario.Status.ABERTO) {
            throw new IllegalStateException("Prontuario nao esta aberto");
        }

        if (novoStatus != Prontuario.Status.ALTA && novoStatus != Prontuario.Status.ENCERRADO) {
            throw new IllegalStateException("Status invalido para fechamento");
        }

        prontuario.setStatus(novoStatus);
        return ProntuarioResponse.fromEntity(prontuarioRepository.save(prontuario));
    }

    @Transactional(readOnly = true)
    public List<EvolucaoResponse> listarEvolucoes(Long prontuarioId) {
        if (!prontuarioRepository.existsById(prontuarioId)) {
            throw new EntityNotFoundException("Prontuario nao encontrado");
        }
        return evolucaoRepository.findByProntuarioIdOrderByDataRegistroDesc(prontuarioId).stream()
            .map(EvolucaoResponse::fromEntity)
            .toList();
    }

    @Transactional
    public EvolucaoResponse registrarEvolucao(Long prontuarioId, EvolucaoRequest request) {
        Prontuario prontuario = prontuarioRepository.findById(prontuarioId)
            .orElseThrow(() -> new EntityNotFoundException("Prontuario nao encontrado"));

        if (prontuario.getStatus() != Prontuario.Status.ABERTO) {
            throw new IllegalStateException("Prontuario nao esta aberto para novas evolucoes");
        }

        Atendimento atendimento = null;
        if (request.getAtendimentoId() != null) {
            atendimento = atendimentoRepository.findById(request.getAtendimentoId())
                .orElseThrow(() -> new EntityNotFoundException("Atendimento nao encontrado"));
        }

        Evolucao evolucao = Evolucao.builder()
            .prontuario(prontuario)
            .atendimento(atendimento)
            .descricao(request.getDescricao())
            .dadosEspecificos(request.getDadosEspecificos())
            .build();

        return EvolucaoResponse.fromEntity(evolucaoRepository.save(evolucao));
    }
}
