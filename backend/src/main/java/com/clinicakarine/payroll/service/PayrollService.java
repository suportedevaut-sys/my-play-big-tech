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
import com.clinicakarine.rh.model.Colaborador;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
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
    private final ColaboradorRepository colaboradorRepository;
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
        List<Colaborador> colaboradores = colaboradorRepository.findByStatusInOrderByTerapeuta_Nome(
            List.of(Colaborador.Status.ATIVO, Colaborador.Status.FERIAS)
        );
        YearMonth ym = YearMonth.parse(competencia);
        LocalDateTime inicio = ym.atDay(1).atStartOfDay();
        LocalDateTime fim = ym.atEndOfMonth().atTime(23, 59, 59);

        for (Colaborador c : colaboradores) {
            List<Atendimento> realizados = List.of();
            BigDecimal bruto;
            BigDecimal valorSessaoSnapshot = BigDecimal.ZERO;

            if (c.getTerapeuta() != null && c.getValorPorSessao() != null) {
                realizados = atendimentoRepository
                    .findByTerapeutaIdAndStatusAndDataHoraBetween(
                        c.getTerapeuta().getId(), Atendimento.Status.REALIZADO, inicio, fim
                    );
                valorSessaoSnapshot = c.getValorPorSessao();
                bruto = valorSessaoSnapshot.multiply(BigDecimal.valueOf(realizados.size()));
            } else if (c.getSalarioFixo() != null) {
                bruto = c.getSalarioFixo();
            } else {
                bruto = BigDecimal.ZERO;
            }

            BigDecimal adiantamentos = adiantamentoRepository.sumByColaboradorAndCompetencia(c.getId(), competencia);

            BigDecimal inss = BigDecimal.ZERO;
            BigDecimal irrf = BigDecimal.ZERO;

            if (c.getTipoContrato() == Colaborador.TipoContrato.CLT) {
                inss = calcularInss(bruto);
                irrf = calcularIrrf(bruto.subtract(inss));
            }

            BigDecimal totalDescontos = inss.add(irrf).add(adiantamentos);
            BigDecimal liquido = bruto.subtract(totalDescontos);
            LocalDate dataPag = calcularDataPagamento(c.getDataPagamento(), ym);

            FolhaPagamento folha = folhaRepository.findByColaboradorIdAndCompetencia(c.getId(), competencia)
                .orElse(FolhaPagamento.builder()
                    .colaborador(c)
                    .competencia(competencia)
                    .build());

            folha.setTotalAtendimentos(realizados.size());
            folha.setValorPorSessao(valorSessaoSnapshot);
            folha.setValorBruto(bruto);
            folha.setDescontoInss(inss);
            folha.setDescontoIrrf(irrf);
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

        CategoriaLancamento catSalario = categoriaRepository
            .findByNomeAndTipo("salario_terapeuta", CategoriaLancamento.Tipo.SAIDA)
            .orElse(null);

        if (catSalario != null) {
            Colaborador c = f.getColaborador();
            String nome = c.getNome() != null ? c.getNome()
                : (c.getTerapeuta() != null ? c.getTerapeuta().getNome() : "Colaborador");
            Lancamento lancamento = Lancamento.builder()
                .tipo(Lancamento.Tipo.SAIDA)
                .categoria(catSalario)
                .descricao("Pagamento " + nome + " — " + f.getCompetencia())
                .valor(f.getValorLiquido())
                .dataVencimento(f.getDataPagamento())
                .dataPagamento(LocalDate.now())
                .terapeuta(c.getTerapeuta())
                .status(Lancamento.Status.PAGO)
                .build();
            lancamentoRepository.save(lancamento);
        }

        return FolhaResponse.fromEntity(folhaRepository.save(f));
    }

    private LocalDate calcularDataPagamento(Colaborador.DataPagamento regra, YearMonth competencia) {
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

    // --- Tabela INSS 2026 (progressiva) ---
    private static final BigDecimal[] INSS_FAIXAS = {
        new BigDecimal("1621.00"),
        new BigDecimal("2902.84"),
        new BigDecimal("4354.27"),
        new BigDecimal("8475.55"),
    };
    private static final BigDecimal[] INSS_ALIQUOTAS = {
        new BigDecimal("0.075"),
        new BigDecimal("0.09"),
        new BigDecimal("0.12"),
        new BigDecimal("0.14"),
    };

    private BigDecimal calcularInss(BigDecimal bruto) {
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal anterior = BigDecimal.ZERO;

        for (int i = 0; i < INSS_FAIXAS.length; i++) {
            if (bruto.compareTo(anterior) <= 0) break;
            BigDecimal teto = INSS_FAIXAS[i].min(bruto);
            BigDecimal faixa = teto.subtract(anterior);
            total = total.add(faixa.multiply(INSS_ALIQUOTAS[i]));
            anterior = INSS_FAIXAS[i];
        }

        return total.setScale(2, RoundingMode.HALF_UP);
    }

    // --- Tabela IRRF 2026 (com isenção até R$ 5.000) ---
    private static final BigDecimal[] IRRF_FAIXAS = {
        new BigDecimal("2259.20"),
        new BigDecimal("2826.65"),
        new BigDecimal("3751.05"),
        new BigDecimal("4664.68"),
    };
    private static final BigDecimal[] IRRF_ALIQUOTAS = {
        new BigDecimal("0.075"),
        new BigDecimal("0.15"),
        new BigDecimal("0.225"),
        new BigDecimal("0.275"),
    };
    private static final BigDecimal[] IRRF_DEDUCAO = {
        new BigDecimal("169.44"),
        new BigDecimal("381.44"),
        new BigDecimal("662.77"),
        new BigDecimal("896.00"),
    };
    private static final BigDecimal IRRF_ISENCAO_2026 = new BigDecimal("5000.00");

    private BigDecimal calcularIrrf(BigDecimal baseCalculo) {
        // Isenção ampliada 2026: até R$ 5.000 isento
        if (baseCalculo.compareTo(IRRF_ISENCAO_2026) <= 0) {
            return BigDecimal.ZERO;
        }

        int faixa = -1;
        for (int i = IRRF_FAIXAS.length - 1; i >= 0; i--) {
            if (baseCalculo.compareTo(IRRF_FAIXAS[i]) > 0) {
                faixa = i;
                break;
            }
        }
        if (faixa < 0) return BigDecimal.ZERO;

        BigDecimal imposto = baseCalculo.multiply(IRRF_ALIQUOTAS[faixa]).subtract(IRRF_DEDUCAO[faixa]);
        return imposto.max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    private FolhaPagamento findOrThrow(Long id) {
        return folhaRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Folha não encontrada"));
    }
}
