package com.clinicakarine.payroll;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.payroll.model.Adiantamento;
import com.clinicakarine.payroll.repository.AdiantamentoRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.rh.model.Colaborador;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import com.clinicakarine.tiss.repository.LoteTISSRepository;
import com.clinicakarine.tiss.repository.FaturamentoPlanoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
class PayrollApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private FolhaPagamentoRepository folhaRepository;
    @Autowired private AdiantamentoRepository adiantamentoRepository;
    @Autowired private AtendimentoRepository atendimentoRepository;
    @Autowired private TerapeutaRepository terapeutaRepository;
    @Autowired private ColaboradorRepository colaboradorRepository;
    @Autowired private PacienteRepository pacienteRepository;
    @Autowired private LancamentoRepository lancamentoRepository;
    @Autowired private CategoriaLancamentoRepository categoriaRepository;
    @Autowired private GlosaRepository glosaRepository;
    @Autowired private GuiaTISSRepository guiaRepository;
    @Autowired private LoteTISSRepository loteRepository;
    @Autowired private FaturamentoPlanoRepository faturamentoRepository;
    @Autowired private EvolucaoRepository evolucaoRepository;
    @Autowired private ProntuarioRepository prontuarioRepository;

    private Terapeuta terapeuta;
    private Colaborador colaborador;
    private Paciente paciente;

    @BeforeEach
    void setUp() {
        evolucaoRepository.deleteAll();
        prontuarioRepository.deleteAll();
        glosaRepository.deleteAll();
        guiaRepository.deleteAll();
        loteRepository.deleteAll();
        faturamentoRepository.deleteAll();
        lancamentoRepository.deleteAll();
        folhaRepository.deleteAll();
        adiantamentoRepository.deleteAll();
        colaboradorRepository.deleteAll();
        atendimentoRepository.deleteAll();
        pacienteRepository.deleteAll();
        terapeutaRepository.deleteAll();

        terapeuta = terapeutaRepository.save(Terapeuta.builder()
            .nome("Dr. Ana")
            .cpf("11122233344")
            .registroConselho("CREFITO-456")
            .build());

        colaborador = colaboradorRepository.save(Colaborador.builder()
            .terapeuta(terapeuta)
            .tipoContrato(Colaborador.TipoContrato.PJ)
            .valorPorSessao(new BigDecimal("100.00"))
            .dataAdmissao(LocalDate.of(2025, 1, 1))
            .dataPagamento(Colaborador.DataPagamento.DIA_5)
            .build());

        paciente = pacienteRepository.save(Paciente.builder()
            .nome("Carlos Teste")
            .cpf("99988877766")
            .telefone("11999999999")
            .email("carlos@email.com")
            .dataNascimento(LocalDate.of(1985, 6, 20))
            .build());
    }

    @Test
    void deveCalcularFolhaComAtendimentosRealizados() throws Exception {
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 5, 10, 0));
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 12, 14, 0));
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 20, 9, 0));

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].terapeutaNome").value("Dr. Ana"))
            .andExpect(jsonPath("$[0].totalAtendimentos").value(3))
            .andExpect(jsonPath("$[0].valorPorSessao").value(100.00))
            .andExpect(jsonPath("$[0].valorBruto").value(300.00))
            .andExpect(jsonPath("$[0].totalAdiantamentos").value(0))
            .andExpect(jsonPath("$[0].valorLiquido").value(300.00))
            .andExpect(jsonPath("$[0].status").value("CALCULADA"));
    }

    @Test
    void deveCalcularFolhaDescontandoAdiantamentos() throws Exception {
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 5, 10, 0));
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 12, 14, 0));

        adiantamentoRepository.save(Adiantamento.builder()
            .colaborador(colaborador)
            .valor(new BigDecimal("50.00"))
            .data(LocalDate.of(2026, 3, 10))
            .competencia("2026-03")
            .build());

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].valorBruto").value(200.00))
            .andExpect(jsonPath("$[0].totalAdiantamentos").value(50.00))
            .andExpect(jsonPath("$[0].valorLiquido").value(150.00));
    }

    @Test
    void deveCalcularFolhaZeroSemAtendimentos() throws Exception {
        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].totalAtendimentos").value(0))
            .andExpect(jsonPath("$[0].valorBruto").value(0))
            .andExpect(jsonPath("$[0].valorLiquido").value(0));
    }

    @Test
    void naoDeveContarAtendimentosAgendadosNaFolha() throws Exception {
        atendimentoRepository.save(Atendimento.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .dataHora(LocalDateTime.of(2026, 3, 15, 10, 0))
            .status(Atendimento.Status.AGENDADO)
            .build());

        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 10, 10, 0));

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].totalAtendimentos").value(1))
            .andExpect(jsonPath("$[0].valorBruto").value(100.00));
    }

    @Test
    void deveListarFolhaPorCompetencia() throws Exception {
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 5, 10, 0));

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/payroll/2026-03"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].competencia").value("2026-03"));
    }

    @Test
    void deveRetornarListaVaziaParaCompetenciaSemCalculo() throws Exception {
        mockMvc.perform(get("/api/payroll/2025-01"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void deveConferirFolha() throws Exception {
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 5, 10, 0));

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk());

        Long folhaId = folhaRepository.findByCompetenciaOrderByDataPagamento("2026-03").get(0).getId();

        mockMvc.perform(put("/api/payroll/" + folhaId + "/conferir"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONFERIDA"));
    }

    @Test
    void devePagarFolhaEGerarLancamentoSaida() throws Exception {
        categoriaRepository.findByNomeAndTipo("salario_terapeuta", CategoriaLancamento.Tipo.SAIDA)
            .orElseGet(() -> categoriaRepository.save(CategoriaLancamento.builder()
                .nome("salario_terapeuta")
                .tipo(CategoriaLancamento.Tipo.SAIDA)
                .cor("#ef4444")
                .build()));

        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 5, 10, 0));
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 12, 14, 0));

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk());

        Long folhaId = folhaRepository.findByCompetenciaOrderByDataPagamento("2026-03").get(0).getId();

        mockMvc.perform(put("/api/payroll/" + folhaId + "/pagar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("PAGA"));

        List<Lancamento> lancamentos = lancamentoRepository.findAll();
        assertThat(lancamentos).hasSize(1);

        Lancamento l = lancamentos.get(0);
        assertThat(l.getTipo()).isEqualTo(Lancamento.Tipo.SAIDA);
        assertThat(l.getStatus()).isEqualTo(Lancamento.Status.PAGO);
        assertThat(l.getValor()).isEqualByComparingTo(new BigDecimal("200.00"));
        assertThat(l.getDescricao()).contains("Dr. Ana");
    }

    @Test
    void deveRecalcularFolhaComNovosAtendimentos() throws Exception {
        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 5, 10, 0));

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].totalAtendimentos").value(1));

        criarAtendimentoRealizado(LocalDateTime.of(2026, 3, 20, 10, 0));

        mockMvc.perform(post("/api/payroll/2026-03/calcular"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].totalAtendimentos").value(2))
            .andExpect(jsonPath("$[0].valorBruto").value(200.00));
    }

    private Atendimento criarAtendimentoRealizado(LocalDateTime dataHora) {
        return atendimentoRepository.save(Atendimento.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .dataHora(dataHora)
            .status(Atendimento.Status.REALIZADO)
            .build());
    }
}
