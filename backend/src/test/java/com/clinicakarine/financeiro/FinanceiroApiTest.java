package com.clinicakarine.financeiro;

import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.financeiro.service.FinanceiroService;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
class FinanceiroApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private LancamentoRepository lancamentoRepository;

    @Autowired
    private CategoriaLancamentoRepository categoriaRepository;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private AtendimentoRepository atendimentoRepository;

    @Autowired
    private FolhaPagamentoRepository folhaRepository;

    @Autowired
    private GlosaRepository glosaRepository;

    @Autowired
    private GuiaTISSRepository guiaRepository;

    @Autowired
    private LoteTISSRepository loteRepository;

    @Autowired
    private FaturamentoPlanoRepository faturamentoRepository;

    @Autowired
    private FinanceiroService financeiroService;

    @Autowired
    private EvolucaoRepository evolucaoRepository;

    @Autowired
    private ProntuarioRepository prontuarioRepository;

    private CategoriaLancamento categoriaEntrada;
    private CategoriaLancamento categoriaSaida;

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
        pacienteRepository.deleteAll();

        categoriaEntrada = categoriaRepository
            .findByNomeAndTipo("Atendimento Particular", CategoriaLancamento.Tipo.ENTRADA)
            .orElseGet(() -> categoriaRepository.save(CategoriaLancamento.builder()
                .nome("Atendimento Particular")
                .tipo(CategoriaLancamento.Tipo.ENTRADA)
                .cor("#22c55e")
                .build()));

        categoriaSaida = categoriaRepository
            .findByNomeAndTipo("Aluguel", CategoriaLancamento.Tipo.SAIDA)
            .orElseGet(() -> categoriaRepository.save(CategoriaLancamento.builder()
                .nome("Aluguel")
                .tipo(CategoriaLancamento.Tipo.SAIDA)
                .cor("#f97316")
                .build()));
    }

    // --- CRUD ---

    @Test
    void deveCriarLancamentoEntrada() throws Exception {
        String json = String.format("""
            {
                "tipo": "ENTRADA",
                "categoriaId": %d,
                "descricao": "Consulta particular Maria",
                "valor": 150.00,
                "dataVencimento": "2026-04-15",
                "formaPagamento": "PIX"
            }
            """, categoriaEntrada.getId());

        mockMvc.perform(post("/api/financeiro/lancamentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.tipo").value("ENTRADA"))
            .andExpect(jsonPath("$.descricao").value("Consulta particular Maria"))
            .andExpect(jsonPath("$.valor").value(150.00))
            .andExpect(jsonPath("$.formaPagamento").value("PIX"))
            .andExpect(jsonPath("$.status").value("PENDENTE"));
    }

    @Test
    void deveCriarLancamentoSaida() throws Exception {
        String json = String.format("""
            {
                "tipo": "SAIDA",
                "categoriaId": %d,
                "descricao": "Aluguel abril",
                "valor": 3500.00,
                "dataVencimento": "2026-04-10"
            }
            """, categoriaSaida.getId());

        mockMvc.perform(post("/api/financeiro/lancamentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.tipo").value("SAIDA"))
            .andExpect(jsonPath("$.valor").value(3500.00))
            .andExpect(jsonPath("$.formaPagamento").doesNotExist());
    }

    @Test
    void deveListarLancamentos() throws Exception {
        criarLancamento("Entrada 1", BigDecimal.valueOf(100), categoriaEntrada,
            Lancamento.Tipo.ENTRADA, LocalDate.of(2026, 4, 15));
        criarLancamento("Saida 1", BigDecimal.valueOf(200), categoriaSaida,
            Lancamento.Tipo.SAIDA, LocalDate.of(2026, 4, 10));

        mockMvc.perform(get("/api/financeiro/lancamentos"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void deveBuscarLancamentoPorId() throws Exception {
        Lancamento l = criarLancamento("Teste", BigDecimal.valueOf(50), categoriaEntrada,
            Lancamento.Tipo.ENTRADA, LocalDate.of(2026, 4, 15));

        mockMvc.perform(get("/api/financeiro/lancamentos/" + l.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.descricao").value("Teste"));
    }

    @Test
    void deveRetornar404ParaLancamentoInexistente() throws Exception {
        mockMvc.perform(get("/api/financeiro/lancamentos/9999"))
            .andExpect(status().isNotFound());
    }

    // --- Marcar como pago ---

    @Test
    void deveMarcarLancamentoComoPago() throws Exception {
        Lancamento l = criarLancamento("Conta luz", BigDecimal.valueOf(300), categoriaSaida,
            Lancamento.Tipo.SAIDA, LocalDate.of(2026, 4, 10));

        mockMvc.perform(put("/api/financeiro/lancamentos/" + l.getId() + "/pagar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("PAGO"))
            .andExpect(jsonPath("$.dataPagamento").isNotEmpty());
    }

    // --- Dashboard ---

    @Test
    void deveRetornarDashboardComEntradasESaidas() throws Exception {
        Lancamento entrada = criarLancamento("Entrada", BigDecimal.valueOf(500), categoriaEntrada,
            Lancamento.Tipo.ENTRADA, LocalDate.of(2026, 4, 15));
        entrada.setStatus(Lancamento.Status.PAGO);
        entrada.setDataPagamento(LocalDate.of(2026, 4, 15));
        lancamentoRepository.save(entrada);

        Lancamento saida = criarLancamento("Saida", BigDecimal.valueOf(200), categoriaSaida,
            Lancamento.Tipo.SAIDA, LocalDate.of(2026, 4, 10));
        saida.setStatus(Lancamento.Status.PAGO);
        saida.setDataPagamento(LocalDate.of(2026, 4, 10));
        lancamentoRepository.save(saida);

        mockMvc.perform(get("/api/financeiro/dashboard")
                .param("mes", "4")
                .param("ano", "2026"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.entradas").value(500.00))
            .andExpect(jsonPath("$.saidas").value(200.00))
            .andExpect(jsonPath("$.lucro").value(300.00));
    }

    // --- Validacao campos obrigatorios ---

    @Test
    void deveRejeitarSemTipo() throws Exception {
        String json = String.format("""
            {
                "categoriaId": %d,
                "descricao": "Teste",
                "valor": 100.00,
                "dataVencimento": "2026-04-15"
            }
            """, categoriaEntrada.getId());

        mockMvc.perform(post("/api/financeiro/lancamentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarSemValor() throws Exception {
        String json = String.format("""
            {
                "tipo": "ENTRADA",
                "categoriaId": %d,
                "descricao": "Teste",
                "dataVencimento": "2026-04-15"
            }
            """, categoriaEntrada.getId());

        mockMvc.perform(post("/api/financeiro/lancamentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    // --- @Scheduled: marcar atrasados ---

    @Test
    void deveMarcarLancamentoVencidoComoAtrasado() {
        Lancamento l = criarLancamento("Conta vencida", BigDecimal.valueOf(100), categoriaSaida,
            Lancamento.Tipo.SAIDA, LocalDate.now().minusDays(5));

        financeiroService.marcarLancamentosAtrasados();

        Lancamento atualizado = lancamentoRepository.findById(l.getId()).orElseThrow();
        assertThat(atualizado.getStatus()).isEqualTo(Lancamento.Status.ATRASADO);
    }

    @Test
    void naoDeveMarcarLancamentoFuturoComoAtrasado() {
        Lancamento l = criarLancamento("Conta futura", BigDecimal.valueOf(100), categoriaSaida,
            Lancamento.Tipo.SAIDA, LocalDate.now().plusDays(10));

        financeiroService.marcarLancamentosAtrasados();

        Lancamento atualizado = lancamentoRepository.findById(l.getId()).orElseThrow();
        assertThat(atualizado.getStatus()).isEqualTo(Lancamento.Status.PENDENTE);
    }

    @Test
    void naoDeveMarcarLancamentoPagoComoAtrasado() {
        Lancamento l = criarLancamento("Conta paga", BigDecimal.valueOf(100), categoriaSaida,
            Lancamento.Tipo.SAIDA, LocalDate.now().minusDays(5));
        l.setStatus(Lancamento.Status.PAGO);
        l.setDataPagamento(LocalDate.now().minusDays(3));
        lancamentoRepository.save(l);

        financeiroService.marcarLancamentosAtrasados();

        Lancamento atualizado = lancamentoRepository.findById(l.getId()).orElseThrow();
        assertThat(atualizado.getStatus()).isEqualTo(Lancamento.Status.PAGO);
    }

    // --- @Scheduled: inadimplencia automatica ---

    @Test
    void deveMarcarPacienteComoInadimplente() {
        Paciente p = pacienteRepository.save(Paciente.builder()
            .nome("Joao Devedor")
            .cpf("11122233344")
            .telefone("11999999999")
            .email("joao@email.com")
            .dataNascimento(LocalDate.of(1985, 5, 10))
            .build());

        // Lancamento atrasado ha mais de 30 dias
        Lancamento l = criarLancamento("Consulta", BigDecimal.valueOf(150), categoriaEntrada,
            Lancamento.Tipo.ENTRADA, LocalDate.now().minusDays(45));
        l.setStatus(Lancamento.Status.ATRASADO);
        l.setPaciente(p);
        lancamentoRepository.save(l);

        financeiroService.marcarPacientesInadimplentes();

        Paciente atualizado = pacienteRepository.findById(p.getId()).orElseThrow();
        assertThat(atualizado.getStatusFinanceiro()).isEqualTo(Paciente.StatusFinanceiro.INADIMPLENTE);
    }

    @Test
    void naoDeveMarcarPacienteComAtrasoRecente() {
        Paciente p = pacienteRepository.save(Paciente.builder()
            .nome("Maria Recente")
            .cpf("55566677788")
            .telefone("11999999999")
            .email("maria.r@email.com")
            .dataNascimento(LocalDate.of(1990, 3, 20))
            .build());

        // Lancamento atrasado ha apenas 10 dias (menos que 30)
        Lancamento l = criarLancamento("Consulta", BigDecimal.valueOf(100), categoriaEntrada,
            Lancamento.Tipo.ENTRADA, LocalDate.now().minusDays(10));
        l.setStatus(Lancamento.Status.ATRASADO);
        l.setPaciente(p);
        lancamentoRepository.save(l);

        financeiroService.marcarPacientesInadimplentes();

        Paciente atualizado = pacienteRepository.findById(p.getId()).orElseThrow();
        assertThat(atualizado.getStatusFinanceiro()).isEqualTo(Paciente.StatusFinanceiro.EM_DIA);
    }

    // --- FormaPagamento ---

    @Test
    void deveSalvarFormaPagamento() throws Exception {
        String json = String.format("""
            {
                "tipo": "ENTRADA",
                "categoriaId": %d,
                "descricao": "Pagamento cartao",
                "valor": 120.00,
                "dataVencimento": "2026-04-15",
                "formaPagamento": "CARTAO_CREDITO"
            }
            """, categoriaEntrada.getId());

        mockMvc.perform(post("/api/financeiro/lancamentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.formaPagamento").value("CARTAO_CREDITO"));
    }

    // --- Helper ---

    private Lancamento criarLancamento(String descricao, BigDecimal valor,
            CategoriaLancamento categoria, Lancamento.Tipo tipo, LocalDate vencimento) {
        return lancamentoRepository.save(Lancamento.builder()
            .tipo(tipo)
            .categoria(categoria)
            .descricao(descricao)
            .valor(valor)
            .dataVencimento(vencimento)
            .build());
    }
}
