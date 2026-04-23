package com.clinicakarine.atendimentos.service;

import com.clinicakarine.atendimentos.dto.AtendimentoRequest;
import com.clinicakarine.atendimentos.dto.AtendimentoResponse;
import com.clinicakarine.atendimentos.dto.PagamentoParticularRequest;
import com.clinicakarine.atendimentos.dto.ResumoAgendaDia;
import com.clinicakarine.atendimentos.dto.SlotDisponivel;
import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.core.model.User;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.pacientes.dto.ValidacaoResponse;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.model.PacientePlano;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.planos.model.PlanoSaude;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AtendimentoService {

    private final AtendimentoRepository atendimentoRepository;
    private final PacienteRepository pacienteRepository;
    private final PacientePlanoRepository pacientePlanoRepository;
    private final TerapeutaRepository terapeutaRepository;
    private final TabelaProcedimentoRepository procedimentoRepository;
    private final LancamentoRepository lancamentoRepository;
    private final CategoriaLancamentoRepository categoriaLancamentoRepository;

    @Transactional(readOnly = true)
    public List<AtendimentoResponse> listarTodos() {
        return atendimentoRepository.findAll().stream()
            .map(AtendimentoResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public AtendimentoResponse buscarPorId(Long id) {
        return AtendimentoResponse.fromEntity(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<AtendimentoResponse> agendaHoje() {
        return agendaDia(LocalDate.now());
    }

    @Transactional(readOnly = true)
    public List<AtendimentoResponse> agendaDia(LocalDate data) {
        LocalDateTime inicio = data.atStartOfDay();
        LocalDateTime fim = data.atTime(LocalTime.MAX);
        return atendimentoRepository.findByDataHoje(inicio, fim).stream()
            .map(AtendimentoResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ResumoAgendaDia> resumoMes(int mes, int ano) {
        YearMonth ym = YearMonth.of(ano, mes);
        LocalDateTime inicio = ym.atDay(1).atStartOfDay();
        LocalDateTime fim = ym.atEndOfMonth().atTime(LocalTime.MAX);
        return atendimentoRepository.findByDataHoje(inicio, fim).stream()
            .collect(Collectors.groupingBy(a -> a.getDataHora().toLocalDate(), Collectors.counting()))
            .entrySet().stream()
            .map(e -> new ResumoAgendaDia(e.getKey(), e.getValue()))
            .sorted((a, b) -> a.getData().compareTo(b.getData()))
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

    @Transactional(readOnly = true)
    public List<SlotDisponivel> disponibilidade(Long terapeutaId, LocalDate data) {
        if (!terapeutaRepository.existsById(terapeutaId)) {
            throw new EntityNotFoundException("Terapeuta não encontrado");
        }
        LocalDateTime inicio = data.atStartOfDay();
        LocalDateTime fim = data.atTime(LocalTime.MAX);
        List<Atendimento> ocupados = atendimentoRepository
            .findByTerapeutaIdAndDataHoraBetween(terapeutaId, inicio, fim).stream()
            .filter(a -> a.getStatus() != Atendimento.Status.CANCELADO)
            .toList();

        List<SlotDisponivel> slots = new ArrayList<>();
        for (int hora = 8; hora < 18; hora++) {
            LocalDateTime slot = data.atTime(hora, 0);
            boolean conflita = ocupados.stream().anyMatch(a -> a.getDataHora().equals(slot));
            if (!conflita && (data.isAfter(LocalDate.now()) || slot.isAfter(LocalDateTime.now()))) {
                slots.add(new SlotDisponivel(slot, String.format("%02d:00", hora)));
            }
        }
        return slots;
    }

    @Transactional
    public AtendimentoResponse cancelar(Long id) {
        Atendimento a = findOrThrow(id);
        if (a.getStatus() == Atendimento.Status.CANCELADO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Atendimento já está cancelado");
        }
        if (a.getStatus() == Atendimento.Status.REALIZADO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Atendimento já realizado não pode ser cancelado");
        }
        long horasAteAtendimento = java.time.Duration.between(LocalDateTime.now(), a.getDataHora()).toHours();
        if (horasAteAtendimento < 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Cancelamento exige no mínimo 4h de antecedência. Procure a recepção.");
        }
        a.setStatus(Atendimento.Status.CANCELADO);
        return AtendimentoResponse.fromEntity(atendimentoRepository.save(a));
    }

    @Transactional(readOnly = true)
    public List<AtendimentoResponse> futurosDoPaciente(Long pacienteId) {
        if (!pacienteRepository.existsById(pacienteId)) {
            throw new EntityNotFoundException("Paciente não encontrado");
        }
        return atendimentoRepository.findFuturosByPaciente(pacienteId, LocalDateTime.now()).stream()
            .map(AtendimentoResponse::fromEntity)
            .toList();
    }

    @Transactional
    public AtendimentoResponse confirmar(Long id) {
        Atendimento a = findOrThrow(id);
        if (a.getPaciente().isInadimplente()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Paciente INADIMPLENTE — regularize o financeiro antes de confirmar");
        }
        a.setStatus(Atendimento.Status.CONFIRMADO);
        return AtendimentoResponse.fromEntity(atendimentoRepository.save(a));
    }

    @Transactional
    public AtendimentoResponse realizar(Long id) {
        Atendimento a = findOrThrow(id);
        a.setStatus(Atendimento.Status.REALIZADO);
        return AtendimentoResponse.fromEntity(atendimentoRepository.save(a));
    }

    @Transactional
    public AtendimentoResponse cobrarParticular(Long id, PagamentoParticularRequest req, User currentUser) {
        Atendimento a = findOrThrow(id);

        // Só cobra se for particular (sem plano vinculado)
        if (a.getPacientePlano() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Atendimento por plano não é cobrado na recepção");
        }

        if (a.getStatus() == Atendimento.Status.CANCELADO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Atendimento cancelado não pode ser cobrado");
        }

        // Buscar categoria "Atendimento Particular"
        CategoriaLancamento categoria = categoriaLancamentoRepository
            .findByNomeAndTipo("Atendimento Particular", CategoriaLancamento.Tipo.ENTRADA)
            .orElseThrow(() -> new EntityNotFoundException("Categoria 'Atendimento Particular' não encontrada"));

        Lancamento.FormaPagamento formaPagamento = Lancamento.FormaPagamento.valueOf(req.getFormaPagamento());

        // Descrição do lançamento
        String descricao = "Atendimento particular — " + a.getPaciente().getNome();
        if (a.getProcedimento() != null) {
            descricao += " — " + a.getProcedimento().getDescricao();
        }

        // Criar lançamento de entrada
        Lancamento lancamento = Lancamento.builder()
            .tipo(Lancamento.Tipo.ENTRADA)
            .categoria(categoria)
            .descricao(descricao)
            .valor(req.getValor())
            .formaPagamento(formaPagamento)
            .dataVencimento(LocalDate.now())
            .dataPagamento(LocalDate.now())
            .status(Lancamento.Status.PAGO)
            .paciente(a.getPaciente())
            .terapeuta(a.getTerapeuta())
            .createdBy(currentUser)
            .build();

        lancamentoRepository.save(lancamento);

        // Confirmar o atendimento
        a.setStatus(Atendimento.Status.CONFIRMADO);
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
                PlanoSaude plano = pp.getPlanoSaude();
                if (plano.getStatusContrato() == PlanoSaude.StatusContrato.SUSPENSO) {
                    erros.add("BLOQUEADO: plano " + plano.getNome() + " suspenso por inadimplência — converter para particular ou cancelar");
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
