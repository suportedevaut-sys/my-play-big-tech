package com.clinicakarine.atendimentos;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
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
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import com.clinicakarine.tiss.repository.LoteTISSRepository;
import com.clinicakarine.tiss.repository.FaturamentoPlanoRepository;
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
class AtendimentoApiTest {

    @Autowired
    private MockMvc mockMvc;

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
    private CategoriaLancamentoRepository categoriaLancamentoRepository;

    @Autowired
    private GlosaRepository glosaRepository;

    @Autowired
    private GuiaTISSRepository guiaRepository;

    @Autowired
    private LoteTISSRepository loteRepository;

    @Autowired
    private FaturamentoPlanoRepository faturamentoRepository;

    @Autowired
    private EvolucaoRepository evolucaoRepository;

    @Autowired
    private ProntuarioRepository prontuarioRepository;

    private Paciente paciente;
    private Terapeuta terapeuta;
    private CategoriaLancamento categoriaParticular;

    @BeforeEach
    void setUp() {
        evolucaoRepository.deleteAll();
        prontuarioRepository.deleteAll();
        glosaRepository.deleteAll();
        guiaRepository.deleteAll();
        loteRepository.deleteAll();
        faturamentoRepository.deleteAll();
        lancamentoRepository.deleteAll();
        atendimentoRepository.deleteAll();
        colaboradorRepository.deleteAll();
        pacientePlanoRepository.deleteAll();
        procedimentoRepository.deleteAll();
        pacienteRepository.deleteAll();
        terapeutaRepository.deleteAll();
        planoSaudeRepository.deleteAll();

        paciente = pacienteRepository.save(Paciente.builder()
            .nome("Maria Silva")
            .cpf("12345678901")
            .telefone("11999999999")
            .email("maria@email.com")
            .dataNascimento(LocalDate.of(1990, 1, 15))
            .build());

        terapeuta = terapeutaRepository.save(Terapeuta.builder()
            .nome("Dr. Carlos")
            .cpf("98765432100")
            .registroConselho("CREFITO-123")
            .build());

        categoriaParticular = categoriaLancamentoRepository
            .findByNomeAndTipo("Atendimento Particular", CategoriaLancamento.Tipo.ENTRADA)
            .orElseGet(() -> categoriaLancamentoRepository.save(CategoriaLancamento.builder()
                .nome("Atendimento Particular")
                .tipo(CategoriaLancamento.Tipo.ENTRADA)
                .cor("#22c55e")
                .build()));
    }

    // --- CRUD ---

    @Test
    void deveCriarAtendimento() throws Exception {
        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId(), terapeuta.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.pacienteNome").value("Maria Silva"))
            .andExpect(jsonPath("$.terapeutaNome").value("Dr. Carlos"))
            .andExpect(jsonPath("$.status").value("AGENDADO"));
    }

    @Test
    void deveListarAtendimentos() throws Exception {
        criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));
        criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 11, 0));

        mockMvc.perform(get("/api/atendimentos"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void deveBuscarAtendimentoPorId() throws Exception {
        Atendimento a = criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));

        mockMvc.perform(get("/api/atendimentos/" + a.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.pacienteNome").value("Maria Silva"));
    }

    @Test
    void deveRetornar404ParaAtendimentoInexistente() throws Exception {
        mockMvc.perform(get("/api/atendimentos/9999"))
            .andExpect(status().isNotFound());
    }

    // --- Validacao pre-atendimento ---

    @Test
    void deveBloquearAtendimentoPacienteInadimplente() throws Exception {
        paciente.setStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);
        pacienteRepository.save(paciente);

        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId(), terapeuta.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("pagamento pendente")));
    }

    @Test
    void deveBloquearAtendimentoCarteirinhaVencida() throws Exception {
        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Unimed")
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(30)
            .build());

        PacientePlano pp = pacientePlanoRepository.save(PacientePlano.builder()
            .paciente(paciente)
            .planoSaude(plano)
            .numeroCarteirinha("123456789")
            .validadeCarteirinha(LocalDate.of(2025, 1, 1)) // vencida
            .build());

        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "pacientePlanoId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId(), terapeuta.getId(), pp.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("carteirinha vencida")));
    }

    @Test
    void deveBloquearAtendimentoProcedimentoRequerAutorizacao() throws Exception {
        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Bradesco")
            .prazoFaturamentoDia(10)
            .prazoPagamentoDias(45)
            .build());

        TabelaProcedimento proc = procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000470")
            .descricao("Sessao fisioterapia")
            .valor(new BigDecimal("120.00"))
            .requerAutorizacao(true)
            .build());

        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "procedimentoId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId(), terapeuta.getId(), proc.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("requer autorização")));
    }

    @Test
    void deveLiberarAtendimentoProcedimentoSemAutorizacao() throws Exception {
        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Amil")
            .prazoFaturamentoDia(20)
            .prazoPagamentoDias(30)
            .build());

        TabelaProcedimento proc = procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000471")
            .descricao("Pilates")
            .valor(new BigDecimal("100.00"))
            .requerAutorizacao(false)
            .build());

        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "procedimentoId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId(), terapeuta.getId(), proc.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("AGENDADO"));
    }

    @Test
    void deveLiberarAtendimentoCarteirinhaValida() throws Exception {
        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("SulAmerica")
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(30)
            .build());

        PacientePlano pp = pacientePlanoRepository.save(PacientePlano.builder()
            .paciente(paciente)
            .planoSaude(plano)
            .numeroCarteirinha("987654321")
            .validadeCarteirinha(LocalDate.of(2027, 12, 31)) // valida
            .build());

        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "pacientePlanoId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId(), terapeuta.getId(), pp.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("AGENDADO"));
    }

    @Test
    void deveBloquearComMultiplosErros() throws Exception {
        paciente.setStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);
        pacienteRepository.save(paciente);

        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Unimed")
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(30)
            .build());

        PacientePlano pp = pacientePlanoRepository.save(PacientePlano.builder()
            .paciente(paciente)
            .planoSaude(plano)
            .numeroCarteirinha("123456789")
            .validadeCarteirinha(LocalDate.of(2025, 1, 1)) // vencida
            .build());

        TabelaProcedimento proc = procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000470")
            .descricao("Sessao fisioterapia")
            .valor(new BigDecimal("120.00"))
            .requerAutorizacao(true)
            .build());

        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "pacientePlanoId": %d,
                "procedimentoId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId(), terapeuta.getId(), pp.getId(), proc.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", allOf(
                containsString("pagamento pendente"),
                containsString("carteirinha vencida"),
                containsString("requer autorização")
            )));
    }

    // --- Fluxo de status ---

    @Test
    void deveConfirmarAtendimento() throws Exception {
        Atendimento a = criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));

        mockMvc.perform(put("/api/atendimentos/" + a.getId() + "/confirmar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONFIRMADO"));
    }

    @Test
    void deveRealizarAtendimento() throws Exception {
        Atendimento a = criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));

        mockMvc.perform(put("/api/atendimentos/" + a.getId() + "/realizar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("REALIZADO"));
    }

    // --- Validacao de campos obrigatorios ---

    @Test
    void deveRejeitarSemPacienteId() throws Exception {
        String json = String.format("""
            {
                "terapeutaId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, terapeuta.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarSemTerapeutaId() throws Exception {
        String json = String.format("""
            {
                "pacienteId": %d,
                "dataHora": "2026-04-15T10:00:00"
            }
            """, paciente.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarSemDataHora() throws Exception {
        String json = String.format("""
            {
                "pacienteId": %d,
                "terapeutaId": %d
            }
            """, paciente.getId(), terapeuta.getId());

        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    // --- Caixa da Recepcao (pagamento particular) ---

    @Test
    void deveCobrarParticularComPix() throws Exception {
        Atendimento a = criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));

        String json = """
            {
                "formaPagamento": "PIX",
                "valor": 85.00
            }
            """;

        mockMvc.perform(put("/api/atendimentos/" + a.getId() + "/pagar")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONFIRMADO"));

        // Verificar que lancamento foi criado
        List<Lancamento> lancamentos = lancamentoRepository.findAll();
        assertThat(lancamentos).hasSize(1);

        Lancamento l = lancamentos.get(0);
        assertThat(l.getTipo()).isEqualTo(Lancamento.Tipo.ENTRADA);
        assertThat(l.getFormaPagamento()).isEqualTo(Lancamento.FormaPagamento.PIX);
        assertThat(l.getValor()).isEqualByComparingTo(new BigDecimal("85.00"));
        assertThat(l.getStatus()).isEqualTo(Lancamento.Status.PAGO);
        assertThat(l.getPaciente().getId()).isEqualTo(paciente.getId());
    }

    @Test
    void deveCobrarParticularComDinheiro() throws Exception {
        Atendimento a = criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));

        String json = """
            {
                "formaPagamento": "DINHEIRO",
                "valor": 100.00
            }
            """;

        mockMvc.perform(put("/api/atendimentos/" + a.getId() + "/pagar")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONFIRMADO"));

        Lancamento l = lancamentoRepository.findAll().get(0);
        assertThat(l.getFormaPagamento()).isEqualTo(Lancamento.FormaPagamento.DINHEIRO);
    }

    @Test
    void deveCobrarParticularComCartaoCredito() throws Exception {
        Atendimento a = criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));

        String json = """
            {
                "formaPagamento": "CARTAO_CREDITO",
                "valor": 120.00
            }
            """;

        mockMvc.perform(put("/api/atendimentos/" + a.getId() + "/pagar")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk());

        Lancamento l = lancamentoRepository.findAll().get(0);
        assertThat(l.getFormaPagamento()).isEqualTo(Lancamento.FormaPagamento.CARTAO_CREDITO);
    }

    @Test
    void deveBloquearCobrancaDeAtendimentoPorPlano() throws Exception {
        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Unimed Test")
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(30)
            .build());

        PacientePlano pp = pacientePlanoRepository.save(PacientePlano.builder()
            .paciente(paciente)
            .planoSaude(plano)
            .numeroCarteirinha("123456789")
            .validadeCarteirinha(LocalDate.of(2027, 12, 31))
            .build());

        Atendimento a = atendimentoRepository.save(Atendimento.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .pacientePlano(pp)
            .dataHora(LocalDateTime.of(2026, 4, 15, 10, 0))
            .build());

        String json = """
            {
                "formaPagamento": "PIX",
                "valor": 85.00
            }
            """;

        mockMvc.perform(put("/api/atendimentos/" + a.getId() + "/pagar")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("plano")));

        // Nenhum lancamento deve ter sido criado
        assertThat(lancamentoRepository.findAll()).isEmpty();
    }

    @Test
    void deveBloquearCobrancaDeAtendimentoCancelado() throws Exception {
        Atendimento a = criarAtendimentoNoBanco(paciente, terapeuta, LocalDateTime.of(2026, 4, 15, 10, 0));
        a.setStatus(Atendimento.Status.CANCELADO);
        atendimentoRepository.save(a);

        String json = """
            {
                "formaPagamento": "PIX",
                "valor": 85.00
            }
            """;

        mockMvc.perform(put("/api/atendimentos/" + a.getId() + "/pagar")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error", containsString("cancelado")));

        assertThat(lancamentoRepository.findAll()).isEmpty();
    }

    // --- Helper ---

    private Atendimento criarAtendimentoNoBanco(Paciente paciente, Terapeuta terapeuta, LocalDateTime dataHora) {
        return atendimentoRepository.save(Atendimento.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .dataHora(dataHora)
            .build());
    }
}
