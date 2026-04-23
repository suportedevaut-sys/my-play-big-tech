package com.clinicakarine.assistente.service;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.rh.model.Colaborador;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import com.clinicakarine.tiss.model.GuiaTISS;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class AssistenteFunctions {

    private final AtendimentoRepository atendimentoRepo;
    private final LancamentoRepository lancamentoRepo;
    private final FolhaPagamentoRepository folhaRepo;
    private final ColaboradorRepository colaboradorRepo;
    private final TerapeutaRepository terapeutaRepo;
    private final PacienteRepository pacienteRepo;
    private final GuiaTISSRepository guiaRepo;
    private final PlanoSaudeRepository planoRepo;

    @Transactional(readOnly = true)
    public Map<String, Object> executar(String funcao, Map<String, Object> args) {
        return switch (funcao) {
            case "atendimentos_hoje" -> atendimentosHoje();
            case "atendimentos_por_periodo" -> atendimentosPorPeriodo(args);
            case "agenda_terapeuta" -> agendaTerapeuta(args);
            case "listar_terapeutas" -> listarTerapeutas();
            case "resumo_financeiro_mes" -> resumoFinanceiroMes(args);
            case "lancamentos_pendentes" -> lancamentosPendentes();
            case "lancamentos_atrasados" -> lancamentosAtrasados();
            case "folha_resumo" -> folhaResumo(args);
            case "colaboradores_resumo" -> colaboradoresResumo();
            case "guias_pendentes_resumo" -> guiasPendentesResumo();
            case "total_pacientes" -> totalPacientes();
            case "buscar_paciente" -> buscarPaciente(args);
            default -> Map.of("erro", "Função desconhecida: " + funcao);
        };
    }

    private Map<String, Object> atendimentosHoje() {
        LocalDateTime inicio = LocalDate.now().atStartOfDay();
        LocalDateTime fim = LocalDate.now().atTime(23, 59, 59);
        List<Atendimento> atendimentos = atendimentoRepo.findByDataHoje(inicio, fim);

        Map<String, Long> porStatus = atendimentos.stream()
            .collect(Collectors.groupingBy(a -> a.getStatus().name(), Collectors.counting()));

        Map<String, Long> porTerapeuta = atendimentos.stream()
            .filter(a -> a.getTerapeuta() != null && a.getTerapeuta().getNome() != null)
            .collect(Collectors.groupingBy(a -> a.getTerapeuta().getNome(), Collectors.counting()));

        return Map.of(
            "data", LocalDate.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")),
            "total", atendimentos.size(),
            "porStatus", porStatus,
            "porTerapeuta", porTerapeuta
        );
    }

    private Map<String, Object> atendimentosPorPeriodo(Map<String, Object> args) {
        LocalDate dataInicio = LocalDate.parse((String) args.get("dataInicio"));
        LocalDate dataFim = LocalDate.parse((String) args.get("dataFim"));
        LocalDateTime inicio = dataInicio.atStartOfDay();
        LocalDateTime fim = dataFim.atTime(23, 59, 59);

        List<Atendimento> atendimentos = atendimentoRepo.findByDataHoje(inicio, fim);
        Map<String, Long> porStatus = atendimentos.stream()
            .collect(Collectors.groupingBy(a -> a.getStatus().name(), Collectors.counting()));

        return Map.of(
            "periodo", dataInicio + " a " + dataFim,
            "total", atendimentos.size(),
            "porStatus", porStatus
        );
    }

    private Map<String, Object> agendaTerapeuta(Map<String, Object> args) {
        Long terapeutaId = ((Number) args.get("terapeutaId")).longValue();
        LocalDate data = LocalDate.parse((String) args.get("data"));
        LocalDateTime inicio = data.atStartOfDay();
        LocalDateTime fim = data.atTime(23, 59, 59);

        var terapeuta = terapeutaRepo.findById(terapeutaId).orElse(null);
        if (terapeuta == null) return Map.of("erro", "Terapeuta não encontrado");

        List<Atendimento> atendimentos = atendimentoRepo.findByTerapeutaIdAndDataHoraBetween(terapeutaId, inicio, fim);

        List<Map<String, Object>> agenda = atendimentos.stream().map(a -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("horario", a.getDataHora().format(DateTimeFormatter.ofPattern("HH:mm")));
            item.put("paciente", a.getPaciente() != null ? a.getPaciente().getNome() : "N/A");
            item.put("status", a.getStatus().name());
            return item;
        }).toList();

        return Map.of(
            "terapeuta", terapeuta.getNome(),
            "data", data.format(DateTimeFormatter.ofPattern("dd/MM/yyyy")),
            "totalAtendimentos", atendimentos.size(),
            "agenda", agenda
        );
    }

    private Map<String, Object> listarTerapeutas() {
        var terapeutas = terapeutaRepo.findByAtivoTrue();
        List<Map<String, Object>> lista = terapeutas.stream().map(t -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", t.getId());
            item.put("nome", t.getNome());
            item.put("especialidades", t.getEspecialidades() != null
                ? t.getEspecialidades().stream().map(e -> e.getNome()).toList()
                : List.of());
            return item;
        }).toList();
        return Map.of("terapeutas", lista, "total", terapeutas.size());
    }

    private Map<String, Object> resumoFinanceiroMes(Map<String, Object> args) {
        String competencia = (String) args.getOrDefault("competencia",
            YearMonth.now().format(DateTimeFormatter.ofPattern("yyyy-MM")));
        YearMonth ym = YearMonth.parse(competencia);
        LocalDate inicio = ym.atDay(1);
        LocalDate fim = ym.atEndOfMonth();

        BigDecimal receitas = lancamentoRepo.sumByTipoAndPeriodo(Lancamento.Tipo.ENTRADA, inicio, fim);
        BigDecimal despesas = lancamentoRepo.sumByTipoAndPeriodo(Lancamento.Tipo.SAIDA, inicio, fim);
        if (receitas == null) receitas = BigDecimal.ZERO;
        if (despesas == null) despesas = BigDecimal.ZERO;

        List<Lancamento> pendentes = lancamentoRepo.findByStatusAndDataVencimentoBefore(
            Lancamento.Status.PENDENTE, fim.plusDays(1));
        long contasPendentes = pendentes.stream()
            .filter(l -> !l.getDataVencimento().isBefore(inicio))
            .count();

        return Map.of(
            "competencia", competencia,
            "receitas", receitas,
            "despesas", despesas,
            "saldo", receitas.subtract(despesas),
            "contasPendentesNoMes", contasPendentes
        );
    }

    private Map<String, Object> lancamentosPendentes() {
        List<Lancamento> pendentes = lancamentoRepo.findByStatusAndDataVencimentoBefore(
            Lancamento.Status.PENDENTE, LocalDate.now().plusYears(1));

        List<Map<String, Object>> lista = pendentes.stream()
            .sorted(Comparator.comparing(Lancamento::getDataVencimento))
            .limit(20)
            .map(l -> {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("descricao", l.getDescricao());
                item.put("valor", l.getValor());
                item.put("tipo", l.getTipo().name());
                item.put("vencimento", l.getDataVencimento().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")));
                return item;
            }).toList();

        return Map.of("pendentes", lista, "total", pendentes.size());
    }

    private Map<String, Object> lancamentosAtrasados() {
        List<Lancamento> atrasados = lancamentoRepo.findByStatusAndDataVencimentoBefore(
            Lancamento.Status.PENDENTE, LocalDate.now());

        BigDecimal totalAtrasado = atrasados.stream()
            .map(Lancamento::getValor)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Map<String, Object>> lista = atrasados.stream()
            .sorted(Comparator.comparing(Lancamento::getDataVencimento))
            .map(l -> {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("descricao", l.getDescricao());
                item.put("valor", l.getValor());
                item.put("tipo", l.getTipo().name());
                item.put("vencimento", l.getDataVencimento().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")));
                return item;
            }).toList();

        return Map.of("atrasados", lista, "total", atrasados.size(), "valorTotal", totalAtrasado);
    }

    private Map<String, Object> folhaResumo(Map<String, Object> args) {
        String competencia = (String) args.getOrDefault("competencia",
            YearMonth.now().minusMonths(1).format(DateTimeFormatter.ofPattern("yyyy-MM")));

        var folhas = folhaRepo.findByCompetenciaOrderByDataPagamento(competencia);

        BigDecimal totalBruto = folhas.stream().map(f -> f.getValorBruto()).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalLiquido = folhas.stream().map(f -> f.getValorLiquido()).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalInss = folhas.stream().map(f -> f.getDescontoInss()).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalIrrf = folhas.stream().map(f -> f.getDescontoIrrf()).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Long> porStatus = folhas.stream()
            .collect(Collectors.groupingBy(f -> f.getStatus().name(), Collectors.counting()));

        return Map.of(
            "competencia", competencia,
            "totalColaboradores", folhas.size(),
            "totalBruto", totalBruto,
            "totalLiquido", totalLiquido,
            "totalInss", totalInss,
            "totalIrrf", totalIrrf,
            "porStatus", porStatus
        );
    }

    private Map<String, Object> colaboradoresResumo() {
        var ativos = colaboradorRepo.findByStatusInOrderByTerapeuta_Nome(
            List.of(Colaborador.Status.ATIVO, Colaborador.Status.FERIAS));

        Map<String, Long> porSetor = ativos.stream()
            .filter(c -> c.getSetor() != null)
            .collect(Collectors.groupingBy(c -> c.getSetor().name(), Collectors.counting()));

        Map<String, Long> porContrato = ativos.stream()
            .collect(Collectors.groupingBy(c -> c.getTipoContrato().name(), Collectors.counting()));

        return Map.of(
            "totalAtivos", ativos.size(),
            "porSetor", porSetor,
            "porTipoContrato", porContrato
        );
    }

    private Map<String, Object> guiasPendentesResumo() {
        var guias = guiaRepo.findByStatusAndLoteIsNull(GuiaTISS.Status.PENDENTE);

        Map<String, List<GuiaTISS>> porPlano = guias.stream()
            .filter(g -> g.getPacientePlano() != null && g.getPacientePlano().getPlanoSaude() != null)
            .collect(Collectors.groupingBy(g -> g.getPacientePlano().getPlanoSaude().getNome()));

        Map<String, Object> resumoPorPlano = new LinkedHashMap<>();
        for (var entry : porPlano.entrySet()) {
            BigDecimal valor = entry.getValue().stream()
                .map(GuiaTISS::getValorInformado)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            resumoPorPlano.put(entry.getKey(), Map.of("quantidade", entry.getValue().size(), "valor", valor));
        }

        BigDecimal totalValor = guias.stream()
            .map(GuiaTISS::getValorInformado)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return Map.of(
            "totalGuias", guias.size(),
            "valorTotal", totalValor,
            "porPlano", resumoPorPlano
        );
    }

    private Map<String, Object> totalPacientes() {
        long total = pacienteRepo.count();
        return Map.of("totalCadastrados", total);
    }

    private Map<String, Object> buscarPaciente(Map<String, Object> args) {
        String termo = (String) args.get("termo");
        var pacientes = pacienteRepo.findByNomeOrCpfWithPlanos(termo);

        List<Map<String, Object>> lista = pacientes.stream().limit(10).map(p -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", p.getId());
            item.put("nome", p.getNome());
            item.put("cpf", p.getCpf());
            item.put("telefone", p.getTelefone());
            return item;
        }).toList();

        return Map.of("pacientes", lista, "total", pacientes.size());
    }
}
