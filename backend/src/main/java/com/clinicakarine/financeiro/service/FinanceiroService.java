package com.clinicakarine.financeiro.service;

import com.clinicakarine.core.model.User;
import com.clinicakarine.financeiro.dto.DashboardResponse;
import com.clinicakarine.financeiro.dto.LancamentoRequest;
import com.clinicakarine.financeiro.dto.LancamentoResponse;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import jakarta.persistence.EntityNotFoundException;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class FinanceiroService {

    private final LancamentoRepository lancamentoRepository;
    private final CategoriaLancamentoRepository categoriaRepository;
    private final PlanoSaudeRepository planoRepository;
    private final TerapeutaRepository terapeutaRepository;
    private final PacienteRepository pacienteRepository;

    @Transactional(readOnly = true)
    public List<LancamentoResponse> listarTodos() {
        return lancamentoRepository.findAll().stream()
            .map(LancamentoResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public LancamentoResponse buscarPorId(Long id) {
        return LancamentoResponse.fromEntity(findOrThrow(id));
    }

    @Transactional
    public LancamentoResponse criar(LancamentoRequest req, User currentUser) {
        CategoriaLancamento categoria = categoriaRepository.findById(req.getCategoriaId())
            .orElseThrow(() -> new EntityNotFoundException("Categoria não encontrada"));

        Lancamento l = Lancamento.builder()
            .tipo(Lancamento.Tipo.valueOf(req.getTipo()))
            .categoria(categoria)
            .descricao(req.getDescricao())
            .valor(req.getValor())
            .dataVencimento(req.getDataVencimento())
            .dataPagamento(req.getDataPagamento())
            .formaPagamento(req.getFormaPagamento() != null ? Lancamento.FormaPagamento.valueOf(req.getFormaPagamento()) : null)
            .status(req.getStatus() != null ? Lancamento.Status.valueOf(req.getStatus()) : Lancamento.Status.PENDENTE)
            .createdBy(currentUser)
            .build();

        if (req.getPlanoSaudeId() != null) {
            l.setPlanoSaude(planoRepository.findById(req.getPlanoSaudeId()).orElse(null));
        }
        if (req.getTerapeutaId() != null) {
            l.setTerapeuta(terapeutaRepository.findById(req.getTerapeutaId()).orElse(null));
        }
        if (req.getPacienteId() != null) {
            l.setPaciente(pacienteRepository.findById(req.getPacienteId()).orElse(null));
        }

        return LancamentoResponse.fromEntity(lancamentoRepository.save(l));
    }

    @Transactional
    public LancamentoResponse marcarComoPago(Long id) {
        Lancamento l = findOrThrow(id);
        l.setStatus(Lancamento.Status.PAGO);
        l.setDataPagamento(LocalDate.now());
        LancamentoResponse response = LancamentoResponse.fromEntity(lancamentoRepository.save(l));

        // Recalcular status financeiro do paciente
        if (l.getPaciente() != null) {
            recalcularStatusPaciente(l.getPaciente().getId());
        }

        return response;
    }

    @Transactional
    public void recalcularStatusPaciente(Long pacienteId) {
        Paciente paciente = pacienteRepository.findById(pacienteId).orElse(null);
        if (paciente == null) return;

        boolean temAtrasado = lancamentoRepository.existsAtrasadoByPacienteId(pacienteId);

        if (temAtrasado && paciente.getStatusFinanceiro() != Paciente.StatusFinanceiro.INADIMPLENTE) {
            paciente.setStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);
            pacienteRepository.save(paciente);
            log.info("Paciente {} marcado como INADIMPLENTE", paciente.getNome());
        } else if (!temAtrasado && paciente.getStatusFinanceiro() == Paciente.StatusFinanceiro.INADIMPLENTE) {
            paciente.setStatusFinanceiro(Paciente.StatusFinanceiro.EM_DIA);
            pacienteRepository.save(paciente);
            log.info("Paciente {} voltou para EM_DIA apos pagamento", paciente.getNome());
        }
    }

    public DashboardResponse dashboard(int mes, int ano) {
        YearMonth ym = YearMonth.of(ano, mes);
        LocalDate inicio = ym.atDay(1);
        LocalDate fim = ym.atEndOfMonth();

        BigDecimal entradas = lancamentoRepository.sumByTipoAndPeriodo(Lancamento.Tipo.ENTRADA, inicio, fim);
        BigDecimal saidas = lancamentoRepository.sumByTipoAndPeriodo(Lancamento.Tipo.SAIDA, inicio, fim);
        BigDecimal lucro = entradas.subtract(saidas);

        return new DashboardResponse(entradas, saidas, lucro, List.of());
    }

    /**
     * Roda todo dia a meia-noite: marca lancamentos PENDENTE com vencimento passado como ATRASADO.
     */
    @Scheduled(cron = "0 0 0 * * *")
    @SchedulerLock(name = "marcarLancamentosAtrasados", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void marcarLancamentosAtrasados() {
        List<Lancamento> vencidos = lancamentoRepository
            .findByStatusAndDataVencimentoBefore(Lancamento.Status.PENDENTE, LocalDate.now());

        if (vencidos.isEmpty()) {
            return;
        }

        for (Lancamento l : vencidos) {
            l.setStatus(Lancamento.Status.ATRASADO);
        }
        lancamentoRepository.saveAll(vencidos);
        log.info("Lancamentos marcados como ATRASADO: {}", vencidos.size());
    }

    /**
     * Roda todo dia as 00:05: pacientes com lancamento atrasado ha mais de 30 dias viram INADIMPLENTE.
     */
    @Scheduled(cron = "0 5 0 * * *")
    @SchedulerLock(name = "marcarPacientesInadimplentes", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void marcarPacientesInadimplentes() {
        LocalDate limite = LocalDate.now().minusDays(30);
        List<Long> pacienteIds = lancamentoRepository.findPacienteIdsComLancamentoAtrasadoAntesDe(limite);

        if (pacienteIds.isEmpty()) {
            return;
        }

        int count = 0;
        for (Long id : pacienteIds) {
            pacienteRepository.findById(id).ifPresent(p -> {
                if (p.getStatusFinanceiro() != Paciente.StatusFinanceiro.INADIMPLENTE) {
                    p.setStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);
                    pacienteRepository.save(p);
                }
            });
            count++;
        }
        log.info("Pacientes marcados como INADIMPLENTE: {}", count);
    }

    private Lancamento findOrThrow(Long id) {
        return lancamentoRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Lançamento não encontrado"));
    }
}
