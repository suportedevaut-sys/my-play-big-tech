package com.clinicakarine.glosas;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.glosas.model.Glosa;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.model.PacientePlano;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.model.TabelaProcedimento;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.planos.repository.TabelaProcedimentoRepository;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import com.clinicakarine.tiss.model.GuiaTISS;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.tiss.repository.FaturamentoPlanoRepository;
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import com.clinicakarine.tiss.repository.LoteTISSRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
class GlosaApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private GlosaRepository glosaRepository;

    @Autowired
    private GuiaTISSRepository guiaRepository;

    @Autowired
    private LoteTISSRepository loteRepository;

    @Autowired
    private FaturamentoPlanoRepository faturamentoRepository;

    @Autowired
    private AtendimentoRepository atendimentoRepository;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private TerapeutaRepository terapeutaRepository;

    @Autowired
    private ColaboradorRepository colaboradorRepository;

    @Autowired
    private PlanoSaudeRepository planoSaudeRepository;

    @Autowired
    private PacientePlanoRepository pacientePlanoRepository;

    @Autowired
    private TabelaProcedimentoRepository procedimentoRepository;

    @Autowired
    private LancamentoRepository lancamentoRepository;

    @Autowired
    private FolhaPagamentoRepository folhaRepository;

    @Autowired
    private EvolucaoRepository evolucaoRepository;

    @Autowired
    private ProntuarioRepository prontuarioRepository;

    private GuiaTISS guia;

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
        atendimentoRepository.deleteAll();
        pacientePlanoRepository.deleteAll();
        procedimentoRepository.deleteAll();
        colaboradorRepository.deleteAll();
        pacienteRepository.deleteAll();
        terapeutaRepository.deleteAll();
        planoSaudeRepository.deleteAll();

        Paciente paciente = pacienteRepository.save(Paciente.builder()
            .nome("Joana Pereira")
            .cpf("99988877766")
            .telefone("11777776666")
            .email("joana@email.com")
            .dataNascimento(LocalDate.of(1992, 8, 10))
            .build());

        Terapeuta terapeuta = terapeutaRepository.save(Terapeuta.builder()
            .nome("Dr. Marcos")
            .cpf("44433322211")
            .registroConselho("CREFITO-789")
            .build());

        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Bradesco Saude")
            .codigoOperadoraAns("654321")
            .tipo(PlanoSaude.Tipo.SEGURADORA)
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(45)
            .statusContrato(PlanoSaude.StatusContrato.ATIVO)
            .build());

        TabelaProcedimento procedimento = procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000471")
            .descricao("Pilates terapeutico")
            .valor(new BigDecimal("90.00"))
            .build());

        PacientePlano pacientePlano = pacientePlanoRepository.save(PacientePlano.builder()
            .paciente(paciente)
            .planoSaude(plano)
            .numeroCarteirinha("CARD-99999")
            .validadeCarteirinha(LocalDate.of(2027, 12, 31))
            .build());

        Atendimento atendimento = atendimentoRepository.save(Atendimento.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .pacientePlano(pacientePlano)
            .procedimento(procedimento)
            .dataHora(LocalDateTime.of(2026, 4, 5, 9, 0))
            .status(Atendimento.Status.REALIZADO)
            .build());

        guia = guiaRepository.save(GuiaTISS.builder()
            .numeroGuia("G-TEST-001")
            .tipoGuia(GuiaTISS.TipoGuia.SP_SADT)
            .atendimento(atendimento)
            .pacientePlano(pacientePlano)
            .procedimento(procedimento)
            .valorInformado(new BigDecimal("90.00"))
            .status(GuiaTISS.Status.GLOSADA_PARCIAL)
            .build());
    }

    private Glosa criarGlosa(String codigo, String motivo, BigDecimal valor, Glosa.Status status) {
        return glosaRepository.save(Glosa.builder()
            .guia(guia)
            .codigoGlosa(codigo)
            .motivo(motivo)
            .valorGlosado(valor)
            .status(status)
            .build());
    }

    // --- Listar ---

    @Test
    void deveListarTodasGlosas() throws Exception {
        criarGlosa("GL001", "Procedimento nao autorizado", new BigDecimal("30.00"), Glosa.Status.PENDENTE);
        criarGlosa("GL002", "Guia duplicada", new BigDecimal("20.00"), Glosa.Status.CONTESTADA);

        mockMvc.perform(get("/api/glosas"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void deveListarGlosasPorStatus() throws Exception {
        criarGlosa("GL001", "Procedimento nao autorizado", new BigDecimal("30.00"), Glosa.Status.PENDENTE);
        criarGlosa("GL002", "Guia duplicada", new BigDecimal("20.00"), Glosa.Status.CONTESTADA);
        criarGlosa("GL003", "Prazo expirado", new BigDecimal("10.00"), Glosa.Status.PENDENTE);

        mockMvc.perform(get("/api/glosas").param("status", "PENDENTE"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[0].status").value("PENDENTE"));
    }

    // --- Dashboard ---

    @Test
    void deveRetornarDashboard() throws Exception {
        criarGlosa("GL001", "Motivo 1", new BigDecimal("50.00"), Glosa.Status.PENDENTE);
        criarGlosa("GL002", "Motivo 2", new BigDecimal("30.00"), Glosa.Status.PENDENTE);
        criarGlosa("GL003", "Motivo 3", new BigDecimal("40.00"), Glosa.Status.CONTESTADA);
        criarGlosa("GL004", "Motivo 4", new BigDecimal("20.00"), Glosa.Status.REVERTIDA);
        criarGlosa("GL005", "Motivo 5", new BigDecimal("10.00"), Glosa.Status.ACEITA);

        mockMvc.perform(get("/api/glosas/dashboard"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalPendentes").value(2))
            .andExpect(jsonPath("$.totalContestadas").value(1))
            .andExpect(jsonPath("$.totalAceitas").value(1))
            .andExpect(jsonPath("$.totalRevertidas").value(1))
            .andExpect(jsonPath("$.valorPendente").value(80.0))
            .andExpect(jsonPath("$.valorRecuperado").value(20.0));
    }

    @Test
    void deveRetornarDashboardVazioSemGlosas() throws Exception {
        mockMvc.perform(get("/api/glosas/dashboard"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalPendentes").value(0))
            .andExpect(jsonPath("$.valorPendente").value(0));
    }

    // --- Contestar ---

    @Test
    void deveContestarGlosa() throws Exception {
        Glosa g = criarGlosa("GL001", "Procedimento nao autorizado", new BigDecimal("30.00"), Glosa.Status.PENDENTE);

        String json = """
            {
                "justificativa": "Procedimento estava previamente autorizado conforme protocolo 12345"
            }
            """;

        mockMvc.perform(put("/api/glosas/" + g.getId() + "/contestar")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONTESTADA"))
            .andExpect(jsonPath("$.justificativaContestacao").value(containsString("protocolo 12345")))
            .andExpect(jsonPath("$.dataContestacao").isNotEmpty());
    }

    @Test
    void deveRejeitarContestacaoSemJustificativa() throws Exception {
        Glosa g = criarGlosa("GL001", "Motivo", new BigDecimal("30.00"), Glosa.Status.PENDENTE);

        String json = """
            {
                "justificativa": ""
            }
            """;

        mockMvc.perform(put("/api/glosas/" + g.getId() + "/contestar")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    // --- Aceitar ---

    @Test
    void deveAceitarGlosa() throws Exception {
        Glosa g = criarGlosa("GL001", "Procedimento nao autorizado", new BigDecimal("30.00"), Glosa.Status.PENDENTE);

        mockMvc.perform(put("/api/glosas/" + g.getId() + "/aceitar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ACEITA"))
            .andExpect(jsonPath("$.dataResolucao").isNotEmpty());

        // Verifica que o valor glosado foi somado na guia
        GuiaTISS guiaAtualizada = guiaRepository.findById(guia.getId()).orElseThrow();
        assertThat(guiaAtualizada.getValorGlosado()).isEqualByComparingTo(new BigDecimal("30.00"));
    }

    // --- Reverter ---

    @Test
    void deveReverterGlosaContestada() throws Exception {
        Glosa g = criarGlosa("GL001", "Motivo", new BigDecimal("25.00"), Glosa.Status.CONTESTADA);

        mockMvc.perform(put("/api/glosas/" + g.getId() + "/reverter"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("REVERTIDA"))
            .andExpect(jsonPath("$.dataResolucao").isNotEmpty());
    }

    // --- 404 ---

    @Test
    void deveRetornar404ParaGlosaInexistente() throws Exception {
        mockMvc.perform(put("/api/glosas/9999/aceitar"))
            .andExpect(status().isNotFound());
    }

    // --- Seguranca ---

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void deveNegarAcessoParaRoleNaoAutorizada() throws Exception {
        mockMvc.perform(get("/api/glosas"))
            .andExpect(status().isForbidden());
    }
}
