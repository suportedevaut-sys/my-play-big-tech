package com.clinicakarine.tiss;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.model.PacientePlano;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.model.TabelaProcedimento;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.planos.repository.TabelaProcedimentoRepository;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import com.clinicakarine.tiss.model.FaturamentoPlano;
import com.clinicakarine.tiss.model.GuiaTISS;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.tiss.model.LoteTISS;
import com.clinicakarine.tiss.repository.FaturamentoPlanoRepository;
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import com.clinicakarine.tiss.repository.LoteTISSRepository;
import com.clinicakarine.tiss.service.TissService;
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
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
class TissApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private GuiaTISSRepository guiaRepository;

    @Autowired
    private LoteTISSRepository loteRepository;

    @Autowired
    private FaturamentoPlanoRepository faturamentoRepository;

    @Autowired
    private GlosaRepository glosaRepository;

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
    private TissService tissService;

    private Paciente paciente;
    private Terapeuta terapeuta;
    private PlanoSaude plano;
    private PacientePlano pacientePlano;
    private TabelaProcedimento procedimento;
    @Autowired
    private EvolucaoRepository evolucaoRepository;

    @Autowired
    private ProntuarioRepository prontuarioRepository;

    private Atendimento atendimento;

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

        paciente = pacienteRepository.save(Paciente.builder()
            .nome("Ana Costa")
            .cpf("11122233344")
            .telefone("11888887777")
            .email("ana@email.com")
            .dataNascimento(LocalDate.of(1985, 5, 20))
            .build());

        terapeuta = terapeutaRepository.save(Terapeuta.builder()
            .nome("Dra. Beatriz")
            .cpf("55566677788")
            .registroConselho("CREFITO-456")
            .build());

        plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Unimed Teste")
            .codigoOperadoraAns("123456")
            .tipo(PlanoSaude.Tipo.COOPERATIVA)
            .prazoFaturamentoDia(10)
            .prazoPagamentoDias(30)
            .statusContrato(PlanoSaude.StatusContrato.ATIVO)
            .build());

        procedimento = procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000470")
            .descricao("Fisioterapia motora")
            .valor(new BigDecimal("80.00"))
            .build());

        pacientePlano = pacientePlanoRepository.save(PacientePlano.builder()
            .paciente(paciente)
            .planoSaude(plano)
            .numeroCarteirinha("CARD-12345")
            .validadeCarteirinha(LocalDate.of(2027, 12, 31))
            .build());

        atendimento = atendimentoRepository.save(Atendimento.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .pacientePlano(pacientePlano)
            .procedimento(procedimento)
            .dataHora(LocalDateTime.of(2026, 4, 10, 14, 0))
            .status(Atendimento.Status.REALIZADO)
            .build());
    }

    private GuiaTISS criarGuiaPendente() {
        return guiaRepository.save(GuiaTISS.builder()
            .numeroGuia("G-" + System.currentTimeMillis())
            .tipoGuia(GuiaTISS.TipoGuia.SP_SADT)
            .atendimento(atendimento)
            .pacientePlano(pacientePlano)
            .procedimento(procedimento)
            .valorInformado(new BigDecimal("80.00"))
            .status(GuiaTISS.Status.PENDENTE)
            .build());
    }

    // --- Guias Pendentes ---

    @Test
    void deveListarGuiasPendentes() throws Exception {
        criarGuiaPendente();
        criarGuiaPendente();

        mockMvc.perform(get("/api/tiss/guias/pendentes"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[0].pacienteNome").value("Ana Costa"))
            .andExpect(jsonPath("$[0].planoNome").value("Unimed Teste"))
            .andExpect(jsonPath("$[0].status").value("PENDENTE"));
    }

    @Test
    void deveRetornarListaVaziaQuandoSemGuiasPendentes() throws Exception {
        mockMvc.perform(get("/api/tiss/guias/pendentes"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(0)));
    }

    // --- Gerar Lote ---

    @Test
    void deveGerarLoteComGuiasPendentes() throws Exception {
        criarGuiaPendente();
        criarGuiaPendente();

        mockMvc.perform(post("/api/tiss/lotes/gerar")
                .param("planoId", String.valueOf(plano.getId()))
                .param("competencia", "2026-04"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.planoNome").value("Unimed Teste"))
            .andExpect(jsonPath("$.competencia").value("2026-04"))
            .andExpect(jsonPath("$.status").value("ENVIADO"));

        // Verifica que as guias mudaram pra ENVIADA
        List<GuiaTISS> guias = guiaRepository.findAll();
        assertThat(guias).allMatch(g -> g.getStatus() == GuiaTISS.Status.ENVIADA);
        assertThat(guias).allMatch(g -> g.getLote() != null);

        // Verifica que o faturamento foi criado
        List<FaturamentoPlano> faturamentos = faturamentoRepository.findAll();
        assertThat(faturamentos).hasSize(1);
        assertThat(faturamentos.get(0).getTotalFaturado()).isEqualByComparingTo(new BigDecimal("160.00"));
    }

    @Test
    void deveRejeitarLoteSemGuiasPendentes() throws Exception {
        mockMvc.perform(post("/api/tiss/lotes/gerar")
                .param("planoId", String.valueOf(plano.getId()))
                .param("competencia", "2026-04"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("Nenhuma guia pendente")));
    }

    // --- Lotes por plano ---

    @Test
    void deveListarLotesPorPlano() throws Exception {
        // Gerar um lote primeiro
        criarGuiaPendente();
        tissService.gerarLote(plano.getId(), "2026-04");

        mockMvc.perform(get("/api/tiss/lotes/plano/" + plano.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].competencia").value("2026-04"));
    }

    // --- Download XML ---

    @Test
    void deveDownloadXmlDoLote() throws Exception {
        criarGuiaPendente();
        var loteResponse = tissService.gerarLote(plano.getId(), "2026-04");

        mockMvc.perform(get("/api/tiss/lotes/" + loteResponse.getId() + "/xml"))
            .andExpect(status().isOk())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_XML))
            .andExpect(content().string(containsString("<ans:mensagemTISS")))
            .andExpect(content().string(containsString("Ana Costa")))
            .andExpect(content().string(containsString("50000470")));
    }

    @Test
    void deveRetornar404ParaLoteInexistente() throws Exception {
        mockMvc.perform(get("/api/tiss/lotes/9999/xml"))
            .andExpect(status().isNotFound());
    }

    // --- Faturamentos por plano ---

    @Test
    void deveListarFaturamentosPorPlano() throws Exception {
        criarGuiaPendente();
        tissService.gerarLote(plano.getId(), "2026-04");

        mockMvc.perform(get("/api/tiss/faturamentos/plano/" + plano.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].competencia").value("2026-04"))
            .andExpect(jsonPath("$[0].status").value("ENVIADO"))
            .andExpect(jsonPath("$[0].totalFaturado").value(80.0));
    }

    // --- Importar Retorno ---

    @Test
    void deveImportarRetornoPagoTotal() throws Exception {
        criarGuiaPendente();
        tissService.gerarLote(plano.getId(), "2026-04");
        FaturamentoPlano fat = faturamentoRepository.findAll().get(0);

        String json = """
            {
                "totalPago": 80.00,
                "totalGlosado": 0
            }
            """;

        mockMvc.perform(put("/api/tiss/faturamentos/" + fat.getId() + "/retorno")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("PAGO_TOTAL"))
            .andExpect(jsonPath("$.totalPago").value(80.0))
            .andExpect(jsonPath("$.totalGlosado").value(0));
    }

    @Test
    void deveImportarRetornoPagoParcial() throws Exception {
        criarGuiaPendente();
        tissService.gerarLote(plano.getId(), "2026-04");
        FaturamentoPlano fat = faturamentoRepository.findAll().get(0);

        String json = """
            {
                "totalPago": 60.00,
                "totalGlosado": 20.00
            }
            """;

        mockMvc.perform(put("/api/tiss/faturamentos/" + fat.getId() + "/retorno")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("PAGO_PARCIAL"))
            .andExpect(jsonPath("$.totalPago").value(60.0))
            .andExpect(jsonPath("$.totalGlosado").value(20.0));
    }

    // --- @Scheduled: faturamentos atrasados ---

    @Test
    void deveMarcarFaturamentoAtrasado() {
        criarGuiaPendente();
        tissService.gerarLote(plano.getId(), "2026-03");

        // Simular vencimento no passado
        FaturamentoPlano fat = faturamentoRepository.findAll().get(0);
        fat.setDataVencimento(LocalDate.now().minusDays(5));
        faturamentoRepository.save(fat);

        tissService.marcarFaturamentosAtrasados();

        FaturamentoPlano atualizado = faturamentoRepository.findById(fat.getId()).orElseThrow();
        assertThat(atualizado.getStatus()).isEqualTo(FaturamentoPlano.Status.ATRASADO);
    }

    @Test
    void naoDeveMarcarFaturamentoNaoVencidoComoAtrasado() {
        criarGuiaPendente();
        tissService.gerarLote(plano.getId(), "2026-04");

        // Vencimento no futuro — não deve marcar
        FaturamentoPlano fat = faturamentoRepository.findAll().get(0);
        fat.setDataVencimento(LocalDate.now().plusDays(30));
        faturamentoRepository.save(fat);

        tissService.marcarFaturamentosAtrasados();

        FaturamentoPlano atualizado = faturamentoRepository.findById(fat.getId()).orElseThrow();
        assertThat(atualizado.getStatus()).isEqualTo(FaturamentoPlano.Status.ENVIADO);
    }

    // --- @Scheduled: suspender planos ---

    @Test
    void deveSuspenderPlanoComDoisFaturamentosConsecutivosAtrasados() {
        // Criar dois faturamentos atrasados consecutivos
        FaturamentoPlano f1 = faturamentoRepository.save(FaturamentoPlano.builder()
            .plano(plano)
            .competencia("2026-02")
            .totalFaturado(new BigDecimal("500.00"))
            .dataVencimento(LocalDate.now().minusDays(60))
            .status(FaturamentoPlano.Status.ATRASADO)
            .build());

        FaturamentoPlano f2 = faturamentoRepository.save(FaturamentoPlano.builder()
            .plano(plano)
            .competencia("2026-03")
            .totalFaturado(new BigDecimal("500.00"))
            .dataVencimento(LocalDate.now().minusDays(30))
            .status(FaturamentoPlano.Status.ATRASADO)
            .build());

        tissService.suspenderPlanosInadimplentes();

        PlanoSaude atualizado = planoSaudeRepository.findById(plano.getId()).orElseThrow();
        assertThat(atualizado.getStatusContrato()).isEqualTo(PlanoSaude.StatusContrato.SUSPENSO);
    }

    @Test
    void naoDeveSuspenderPlanoComApenasUmFaturamentoAtrasado() {
        FaturamentoPlano f1 = faturamentoRepository.save(FaturamentoPlano.builder()
            .plano(plano)
            .competencia("2026-03")
            .totalFaturado(new BigDecimal("500.00"))
            .dataVencimento(LocalDate.now().minusDays(30))
            .status(FaturamentoPlano.Status.ATRASADO)
            .build());

        tissService.suspenderPlanosInadimplentes();

        PlanoSaude atualizado = planoSaudeRepository.findById(plano.getId()).orElseThrow();
        assertThat(atualizado.getStatusContrato()).isEqualTo(PlanoSaude.StatusContrato.ATIVO);
    }

    // --- Seguranca ---

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void deveNegarAcessoParaRoleNaoAutorizada() throws Exception {
        mockMvc.perform(get("/api/tiss/guias/pendentes"))
            .andExpect(status().isForbidden());
    }
}
