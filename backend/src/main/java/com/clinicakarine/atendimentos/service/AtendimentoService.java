package com.clinicakarine.atendimentos.service;

import com.clinicakarine.atendimentos.dto.AtendimentoRequest;
import com.clinicakarine.atendimentos.dto.AtendimentoResponse;
import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.core.model.User;
import com.clinicakarine.pacientes.dto.ValidacaoResponse;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.model.PacientePlano;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.planos.model.TabelaProcedimento;
import com.clinicakarine.planos.repository.TabelaProcedimentoRepository;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AtendimentoService {

    private final AtendimentoRepository atendimentoRepository;
    private final PacienteRepository pacienteRepository;
    private final PacientePlanoRepository pacientePlanoRepository;
    private final TerapeutaRepository terapeutaRepository;
    private final TabelaProcedimentoRepository procedimentoRepository;

    public List<AtendimentoResponse> listarTodos() {
        return atendimentoRepository.findAll().stream()
            .map(AtendimentoResponse::fromEntity)
            .toList();
    }

    public AtendimentoResponse buscarPorId(Long id) {
        return AtendimentoResponse.fromEntity(findOrThrow(id));
    }

    public List<AtendimentoResponse> agendaHoje() {
        LocalDateTime inicio = LocalDate.now().atStartOfDay();
        LocalDateTime fim = LocalDate.now().atTime(LocalTime.MAX);
        return atendimentoRepository.findByDataHoje(inicio, fim).stream()
            .map(AtendimentoResponse::fromEntity)
            .toList();
    }

    @Transactional
    public AtendimentoResponse criar(AtendimentoRequest req, User currentUser) {
        Paciente paciente = pacienteRepository.findById(req.getPacienteId())
            .orElseThrow(() -> new EntityNotFoundException("Paciente não encontrado"));
        Terapeuta terapeuta = terapeutaRepository.findById(req.getTerapeutaId())
            .orElseThrow(() -> new EntityNotFoundException("Terapeuta não encontrado"));

        // Validacao pre-atendimento
        ValidacaoResponse validacao = validarPreAtendimento(paciente, req);
        if (!validacao.isLiberado()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                String.join("; ", validacao.getErros()));
        }

        PacientePlano pacientePlano = null;
        if (req.getPacientePlanoId() != null) {
            pacientePlano = pacientePlanoRepository.findById(req.getPacientePlanoId()).orElse(null);
        }

        TabelaProcedimento procedimento = null;
        if (req.getProcedimentoId() != null) {
            procedimento = procedimentoRepository.findById(req.getProcedimentoId()).orElse(null);
        }

        Atendimento atendimento = Atendimento.builder()
            .paciente(paciente)
            .pacientePlano(pacientePlano)
            .terapeuta(terapeuta)
            .procedimento(procedimento)
            .dataHora(req.getDataHora())
            .observacoes(req.getObservacoes())
            .createdBy(currentUser)
            .build();

        return AtendimentoResponse.fromEntity(atendimentoRepository.save(atendimento));
    }

    @Transactional
    public AtendimentoResponse confirmar(Long id) {
        Atendimento a = findOrThrow(id);
        a.setStatus(Atendimento.Status.CONFIRMADO);
        return AtendimentoResponse.fromEntity(atendimentoRepository.save(a));
    }

    @Transactional
    public AtendimentoResponse realizar(Long id) {
        Atendimento a = findOrThrow(id);
        a.setStatus(Atendimento.Status.REALIZADO);
        return AtendimentoResponse.fromEntity(atendimentoRepository.save(a));
    }

    private ValidacaoResponse validarPreAtendimento(Paciente paciente, AtendimentoRequest req) {
        List<String> erros = new ArrayList<>();

        if (paciente.isInadimplente()) {
            erros.add("BLOQUEADO: paciente com pagamento pendente");
        }

        if (req.getPacientePlanoId() != null) {
            pacientePlanoRepository.findById(req.getPacientePlanoId()).ifPresent(pp -> {
                if (pp.getValidadeCarteirinha().isBefore(LocalDate.now())) {
                    erros.add("ALERTA: carteirinha vencida");
                }
            });
        }

        if (req.getProcedimentoId() != null) {
            procedimentoRepository.findById(req.getProcedimentoId()).ifPresent(proc -> {
                if (proc.isRequerAutorizacao()) {
                    erros.add("ALERTA: procedimento requer autorização");
                }
            });
        }

        return new ValidacaoResponse(erros.isEmpty(), erros);
    }

    private Atendimento findOrThrow(Long id) {
        return atendimentoRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Atendimento não encontrado"));
    }
}
