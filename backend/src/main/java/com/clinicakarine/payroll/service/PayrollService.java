package com.clinicakarine.payroll.service;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.payroll.dto.FolhaResponse;
import com.clinicakarine.payroll.model.FolhaPagamento;
import com.clinicakarine.payroll.repository.AdiantamentoRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PayrollService {

    private final FolhaPagamentoRepository folhaRepository;
    private final AdiantamentoRepository adiantamentoRepository;
    private final TerapeutaRepository terapeutaRepository;
    private final AtendimentoRepository atendimentoRepository;
    private final LancamentoRepository lancamentoRepository;
    private final CategoriaLancamentoRepository categoriaRepository;

    @Transactional(readOnly = true)
    public List<FolhaResponse> listarPorCompetencia(String competencia) {
        return folhaRepository.findByCompetenciaOrderByDataPagamento(competencia).stream()
            .map(FolhaResponse::fromEntity)
            .toList();
    }

    @Transactional
    public List<FolhaResponse> calcular(String competencia) {
        List<Terapeuta> terapeutas = terapeutaRepository.findByAtivoTrue();
        YearMonth ym = YearMonth.parse(competencia);
        LocalDateTime inicio = ym.atDay(1).atStartOfDay();
        LocalDateTime fim = ym.atEndOfMonth().atTime(23, 59, 59);

        for (Terapeuta t : terapeutas) {
            List<Atendimento> realizados = atendimentoRepository
                .findByTerapeutaIdAndStatusAndDataHoraBetween(
                    t.getId(), Atendimento.Status.REALIZADO, inicio, fim
                );

            BigDecimal bruto = t.getValorPorSessao().multiply(BigDecimal.valueOf(realizados.size()));
            BigDecimal adiantamentos = adiantamentoRepository.sumByTerapeutaAndCompetencia(t.getId(), competencia);
            BigDecimal liquido = bruto.subtract(adiantamentos);
            LocalDate dataPag = calcularDataPagamento(t.getDataPagamento(), ym);

            FolhaPagamento folha = folhaRepository.findByTerapeutaIdAndCompetencia(t.getId(), competencia)
                .orElse(FolhaPagamento.builder()
                    .terapeuta(t)
                    .competencia(competencia)
                    .build());

            folha.setTotalAtendimentos(realizados.size());
            folha.setValorPorSessao(t.getValorPorSessao());
            folha.setValorBruto(bruto);
            folha.setTotalAdiantamentos(adiantamentos);
            folha.setValorLiquido(liquido);
            folha.setDataPagamento(dataPag);
            folha.setAtendimentos(new HashSet<>(realizados));

            folhaRepository.save(folha);
        }

        return listarPorCompetencia(competencia);
    }

    @Transactional
    public FolhaResponse conferir(Long id) {
        FolhaPagamento f = findOrThrow(id);
        f.setStatus(FolhaPagamento.Status.CONFERIDA);
        return FolhaResponse.fromEntity(folhaRepository.save(f));
    }

    @Transactional
    public FolhaResponse pagar(Long id) {
        FolhaPagamento f = findOrThrow(id);
        f.setStatus(FolhaPagamento.Status.PAGA);
        f.setPagoEm(LocalDateTime.now());

        // Cria lancamento de saida automaticamente
        CategoriaLancamento catSalario = categoriaRepository
            .findByNomeAndTipo("salario_terapeuta", CategoriaLancamento.Tipo.SAIDA)
            .orElse(null);

        if (catSalario != null) {
            Lancamento lancamento = Lancamento.builder()
                .tipo(Lancamento.Tipo.SAIDA)
                .categoria(catSalario)
                .descricao("Pagamento " + f.getTerapeuta().getNome() + " — " + f.getCompetencia())
                .valor(f.getValorLiquido())
                .dataVencimento(f.getDataPagamento())
                .dataPagamento(LocalDate.now())
                .terapeuta(f.getTerapeuta())
                .status(Lancamento.Status.PAGO)
                .build();
            lancamentoRepository.save(lancamento);
        }

        return FolhaResponse.fromEntity(folhaRepository.save(f));
    }

    private LocalDate calcularDataPagamento(Terapeuta.DataPagamento regra, YearMonth competencia) {
        YearMonth mesPagamento = competencia.plusMonths(1);

        return switch (regra) {
            case DIA_5 -> ajustarDiaUtil(mesPagamento.atDay(5));
            case DIA_7 -> ajustarDiaUtil(mesPagamento.atDay(7));
            case DIA_15 -> ajustarDiaUtil(mesPagamento.atDay(15));
            case ULTIMO_DIA_UTIL -> ultimoDiaUtil(competencia);
        };
    }

    private LocalDate ultimoDiaUtil(YearMonth ym) {
        LocalDate data = ym.atEndOfMonth();
        while (data.getDayOfWeek() == DayOfWeek.SATURDAY || data.getDayOfWeek() == DayOfWeek.SUNDAY) {
            data = data.minusDays(1);
        }
        return data;
    }

    private LocalDate ajustarDiaUtil(LocalDate data) {
        while (data.getDayOfWeek() == DayOfWeek.SATURDAY || data.getDayOfWeek() == DayOfWeek.SUNDAY) {
            data = data.minusDays(1);
        }
        return data;
    }

    private FolhaPagamento findOrThrow(Long id) {
        return folhaRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Folha não encontrada"));
    }
}
