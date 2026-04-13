package com.clinicakarine.planos;

import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.model.TabelaProcedimento;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.planos.repository.TabelaProcedimentoRepository;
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

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
class PlanoSaudeApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PlanoSaudeRepository planoRepository;

    @Autowired
    private TabelaProcedimentoRepository procedimentoRepository;

    @Autowired
    private GlosaRepository glosaRepository;

    @Autowired
    private GuiaTISSRepository guiaRepository;

    @Autowired
    private LoteTISSRepository loteRepository;

    @Autowired
    private FaturamentoPlanoRepository faturamentoRepository;

    @Autowired
    private PacientePlanoRepository pacientePlanoRepository;

    @Autowired
    private LancamentoRepository lancamentoRepository;

    @Autowired
    private FolhaPagamentoRepository folhaRepository;

    @Autowired
    private AtendimentoRepository atendimentoRepository;

    @BeforeEach
    void setUp() {
        glosaRepository.deleteAll();
        guiaRepository.deleteAll();
        loteRepository.deleteAll();
        faturamentoRepository.deleteAll();
        lancamentoRepository.deleteAll();
        folhaRepository.deleteAll();
        atendimentoRepository.deleteAll();
        pacientePlanoRepository.deleteAll();
        procedimentoRepository.deleteAll();
        planoRepository.deleteAll();
    }

    @Test
    void deveCriarPlano() throws Exception {
        String json = """
            {
                "nome": "Unimed",
                "codigoOperadoraAns": "302147",
                "tipo": "COOPERATIVA",
                "prazoFaturamentoDia": 15,
                "prazoPagamentoDias": 30,
                "portalUrl": "https://portal.unimed.com.br",
                "contatoNome": "Maria",
                "contatoTelefone": "27999888777",
                "contatoEmail": "maria@unimed.com"
            }
            """;

        mockMvc.perform(post("/api/planos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.nome").value("Unimed"))
            .andExpect(jsonPath("$.codigoOperadoraAns").value("302147"))
            .andExpect(jsonPath("$.tipo").value("COOPERATIVA"))
            .andExpect(jsonPath("$.prazoFaturamentoDia").value(15))
            .andExpect(jsonPath("$.prazoPagamentoDias").value(30))
            .andExpect(jsonPath("$.ativo").value(true));
    }

    @Test
    void deveListarPlanos() throws Exception {
        criarPlanoNoBanco("Unimed");
        criarPlanoNoBanco("Bradesco");

        mockMvc.perform(get("/api/planos"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void deveBuscarPlanoPorId() throws Exception {
        PlanoSaude p = criarPlanoNoBanco("Unimed");

        mockMvc.perform(get("/api/planos/" + p.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Unimed"));
    }

    @Test
    void deveRetornar404ParaIdInexistente() throws Exception {
        mockMvc.perform(get("/api/planos/9999"))
            .andExpect(status().isNotFound());
    }

    @Test
    void deveAtualizarPlano() throws Exception {
        PlanoSaude p = criarPlanoNoBanco("Unimed");

        String json = """
            {
                "nome": "Unimed Serra",
                "prazoFaturamentoDia": 20,
                "prazoPagamentoDias": 45
            }
            """;

        mockMvc.perform(put("/api/planos/" + p.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Unimed Serra"))
            .andExpect(jsonPath("$.prazoFaturamentoDia").value(20))
            .andExpect(jsonPath("$.prazoPagamentoDias").value(45));
    }

    @Test
    void deveRejeitarNomeVazio() throws Exception {
        String json = """
            {
                "nome": "",
                "prazoFaturamentoDia": 15,
                "prazoPagamentoDias": 30
            }
            """;

        mockMvc.perform(post("/api/planos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarSemPrazoFaturamento() throws Exception {
        String json = """
            {
                "nome": "Unimed",
                "prazoPagamentoDias": 30
            }
            """;

        mockMvc.perform(post("/api/planos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarSemPrazoPagamento() throws Exception {
        String json = """
            {
                "nome": "Unimed",
                "prazoFaturamentoDia": 15
            }
            """;

        mockMvc.perform(post("/api/planos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveCriarProcedimento() throws Exception {
        PlanoSaude plano = criarPlanoNoBanco("Unimed");

        String json = String.format("""
            {
                "planoId": %d,
                "codigoTuss": "50000470",
                "descricao": "Sessao de fisioterapia",
                "valor": 85.00,
                "requerAutorizacao": false
            }
            """, plano.getId());

        mockMvc.perform(post("/api/planos/procedimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.codigoTuss").value("50000470"))
            .andExpect(jsonPath("$.descricao").value("Sessao de fisioterapia"))
            .andExpect(jsonPath("$.valor").value(85.00))
            .andExpect(jsonPath("$.requerAutorizacao").value(false))
            .andExpect(jsonPath("$.planoId").value(plano.getId()));
    }

    @Test
    void deveListarProcedimentosDoPlano() throws Exception {
        PlanoSaude plano = criarPlanoNoBanco("Unimed");
        criarProcedimentoNoBanco(plano, "50000470", "Sessao fisioterapia", "85.00");
        criarProcedimentoNoBanco(plano, "50000489", "Sessao pilates", "100.00");

        mockMvc.perform(get("/api/planos/" + plano.getId() + "/procedimentos"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[*].codigoTuss", containsInAnyOrder("50000470", "50000489")));
    }

    @Test
    void deveRejeitarProcedimentoSemCodigoTuss() throws Exception {
        PlanoSaude plano = criarPlanoNoBanco("Unimed");

        String json = String.format("""
            {
                "planoId": %d,
                "descricao": "Sessao de fisioterapia",
                "valor": 85.00
            }
            """, plano.getId());

        mockMvc.perform(post("/api/planos/procedimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarProcedimentoSemValor() throws Exception {
        PlanoSaude plano = criarPlanoNoBanco("Unimed");

        String json = String.format("""
            {
                "planoId": %d,
                "codigoTuss": "50000470",
                "descricao": "Sessao de fisioterapia"
            }
            """, plano.getId());

        mockMvc.perform(post("/api/planos/procedimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    // --- Helpers ---

    private PlanoSaude criarPlanoNoBanco(String nome) {
        return planoRepository.save(PlanoSaude.builder()
            .nome(nome)
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(30)
            .build());
    }

    private void criarProcedimentoNoBanco(PlanoSaude plano, String tuss, String desc, String valor) {
        procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss(tuss)
            .descricao(desc)
            .valor(new BigDecimal(valor))
            .build());
    }
}
