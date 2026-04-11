package com.clinicakarine.financeiro.service;

import com.clinicakarine.core.model.User;
import com.clinicakarine.financeiro.dto.DashboardResponse;
import com.clinicakarine.financeiro.dto.LancamentoRequest;
import com.clinicakarine.financeiro.dto.LancamentoResponse;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FinanceiroService {

    private final LancamentoRepository lancamentoRepository;
    private final CategoriaLancamentoRepository categoriaRepository;
    private final PlanoSaudeRepository planoRepository;
    private final TerapeutaRepository terapeutaRepository;
    private final PacienteRepository pacienteRepository;

    public List<LancamentoResponse> listarTodos() {
        return lancamentoRepository.findAll().stream()
            .map(LancamentoResponse::fromEntity)
            .toList();
    }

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
        return LancamentoResponse.fromEntity(lancamentoRepository.save(l));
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

    private Lancamento findOrThrow(Long id) {
        return lancamentoRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Lançamento não encontrado"));
    }
}
