package com.clinicakarine.relatorios.service;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.relatorios.dto.*;
import com.clinicakarine.rh.model.Colaborador;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import com.clinicakarine.tiss.model.FaturamentoPlano;
import com.clinicakarine.tiss.repository.FaturamentoPlanoRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RelatorioService {

    private final LancamentoRepository lancamentoRepository;
    private final AtendimentoRepository atendimentoRepository;
    private final TerapeutaRepository terapeutaRepository;
    private final ColaboradorRepository colaboradorRepository;
    private final PlanoSaudeRepository planoSaudeRepository;
    private final FaturamentoPlanoRepository faturamentoRepository;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Transactional(readOnly = true)
    public RelatorioFinanceiroResponse relatorioFinanceiro(LocalDate inicio, LocalDate fim) {
        List<Lancamento> lancamentos = lancamentoRepository.findByDataVencimentoBetween(inicio, fim);

        BigDecimal totalEntradas = lancamentos.stream()
            .filter(l -> l.getTipo() == Lancamento.Tipo.ENTRADA && l.getStatus() == Lancamento.Status.PAGO)
            .map(Lancamento::getValor)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalSaidas = lancamentos.stream()
            .filter(l -> l.getTipo() == Lancamento.Tipo.SAIDA && l.getStatus() == Lancamento.Status.PAGO)
            .map(Lancamento::getValor)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<RelatorioFinanceiroResponse.ItemFinanceiro> itens = lancamentos.stream()
            .map(l -> RelatorioFinanceiroResponse.ItemFinanceiro.builder()
                .data(l.getDataVencimento().format(FMT))
                .tipo(l.getTipo().name())
                .categoria(l.getCategoria().getNome())
                .descricao(l.getDescricao())
                .valor(l.getValor())
                .status(l.getStatus().name())
                .formaPagamento(l.getFormaPagamento() != null ? l.getFormaPagamento().name() : null)
                .build())
            .toList();

        return RelatorioFinanceiroResponse.builder()
            .periodo(inicio.format(FMT) + " a " + fim.format(FMT))
            .totalEntradas(totalEntradas)
            .totalSaidas(totalSaidas)
            .saldo(totalEntradas.subtract(totalSaidas))
            .itens(itens)
            .build();
    }

    @Transactional(readOnly = true)
    public RelatorioTerapeutaResponse relatorioTerapeutas(LocalDate inicio, LocalDate fim) {
        LocalDateTime dtInicio = inicio.atStartOfDay();
        LocalDateTime dtFim = fim.plusDays(1).atStartOfDay();

        List<Terapeuta> terapeutas = terapeutaRepository.findAll();

        List<RelatorioTerapeutaResponse.ResumoTerapeuta> resumos = terapeutas.stream()
            .map(t -> {
                List<Atendimento> atendimentos = atendimentoRepository
                    .findByTerapeutaIdAndDataHoraBetween(t.getId(), dtInicio, dtFim);

                int realizados = (int) atendimentos.stream()
                    .filter(a -> a.getStatus() == Atendimento.Status.REALIZADO).count();
                int cancelados = (int) atendimentos.stream()
                    .filter(a -> a.getStatus() == Atendimento.Status.CANCELADO).count();

                BigDecimal valorSessao = colaboradorRepository.findByTerapeutaId(t.getId())
                    .map(Colaborador::getValorPorSessao)
                    .orElse(BigDecimal.ZERO);

                return RelatorioTerapeutaResponse.ResumoTerapeuta.builder()
                    .id(t.getId())
                    .nome(t.getNome())
                    .totalAtendimentos(atendimentos.size())
                    .realizados(realizados)
                    .cancelados(cancelados)
                    .valorPorSessao(valorSessao)
                    .totalFaturado(valorSessao.multiply(BigDecimal.valueOf(realizados)))
                    .build();
            })
            .filter(r -> r.getTotalAtendimentos() > 0)
            .toList();

        return RelatorioTerapeutaResponse.builder()
            .periodo(inicio.format(FMT) + " a " + fim.format(FMT))
            .terapeutas(resumos)
            .build();
    }

    @Transactional(readOnly = true)
    public RelatorioPlanoResponse relatorioPlanos(LocalDate inicio, LocalDate fim) {
        List<PlanoSaude> planos = planoSaudeRepository.findByAtivoTrue();

        List<RelatorioPlanoResponse.ResumoPlano> resumos = planos.stream()
            .map(p -> {
                List<FaturamentoPlano> faturamentos = faturamentoRepository
                    .findByPlanoIdAndDataEnvioBetween(p.getId(), inicio, fim);

                BigDecimal faturado = faturamentos.stream()
                    .map(FaturamentoPlano::getTotalFaturado)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal pago = faturamentos.stream()
                    .map(FaturamentoPlano::getTotalPago)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal glosado = faturamentos.stream()
                    .map(FaturamentoPlano::getTotalGlosado)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

                int totalGuias = faturamentos.size();

                BigDecimal percGlosa = faturado.compareTo(BigDecimal.ZERO) > 0
                    ? glosado.multiply(BigDecimal.valueOf(100)).divide(faturado, 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

                return RelatorioPlanoResponse.ResumoPlano.builder()
                    .id(p.getId())
                    .nome(p.getNome())
                    .totalGuias(totalGuias)
                    .totalFaturado(faturado)
                    .totalPago(pago)
                    .totalGlosado(glosado)
                    .percentualGlosa(percGlosa)
                    .build();
            })
            .filter(r -> r.getTotalFaturado().compareTo(BigDecimal.ZERO) > 0)
            .toList();

        return RelatorioPlanoResponse.builder()
            .periodo(inicio.format(FMT) + " a " + fim.format(FMT))
            .planos(resumos)
            .build();
    }

    @Transactional(readOnly = true)
    public RelatorioInadimplentesResponse relatorioInadimplentes() {
        List<Lancamento> atrasados = lancamentoRepository
            .findByStatusAndDataVencimentoBefore(Lancamento.Status.ATRASADO, LocalDate.now().plusDays(1));

        Map<Long, List<Lancamento>> porPaciente = atrasados.stream()
            .filter(l -> l.getPaciente() != null)
            .collect(Collectors.groupingBy(l -> l.getPaciente().getId()));

        List<RelatorioInadimplentesResponse.PacienteInadimplente> lista = new ArrayList<>();

        for (var entry : porPaciente.entrySet()) {
            Paciente p = entry.getValue().get(0).getPaciente();
            List<Lancamento> lancs = entry.getValue();

            BigDecimal valorDevido = lancs.stream()
                .map(Lancamento::getValor)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

            LocalDate maisAntigo = lancs.stream()
                .map(Lancamento::getDataVencimento)
                .min(LocalDate::compareTo)
                .orElse(null);

            lista.add(RelatorioInadimplentesResponse.PacienteInadimplente.builder()
                .id(p.getId())
                .nome(p.getNome())
                .cpf(p.getCpf())
                .telefone(p.getTelefone())
                .lancamentosAtrasados(lancs.size())
                .valorDevido(valorDevido)
                .vencimentoMaisAntigo(maisAntigo != null ? maisAntigo.format(FMT) : null)
                .build());
        }

        BigDecimal totalDevido = lista.stream()
            .map(RelatorioInadimplentesResponse.PacienteInadimplente::getValorDevido)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return RelatorioInadimplentesResponse.builder()
            .totalInadimplentes(lista.size())
            .valorTotalDevido(totalDevido)
            .pacientes(lista)
            .build();
    }
}
