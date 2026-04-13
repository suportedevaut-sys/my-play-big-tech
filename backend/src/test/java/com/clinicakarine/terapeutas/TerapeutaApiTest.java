package com.clinicakarine.terapeutas;

import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioModeloRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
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

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
class TerapeutaApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TerapeutaRepository terapeutaRepository;

    @Autowired
    private EspecialidadeRepository especialidadeRepository;

    @Autowired
    private GlosaRepository glosaRepository;

    @Autowired
    private GuiaTISSRepository guiaRepository;

    @Autowired
    private LoteTISSRepository loteRepository;

    @Autowired
    private FaturamentoPlanoRepository faturamentoRepository;

    @Autowired
    private LancamentoRepository lancamentoRepository;

    @Autowired
    private FolhaPagamentoRepository folhaRepository;

    @Autowired
    private AtendimentoRepository atendimentoRepository;

    @Autowired
    private EvolucaoRepository evolucaoRepository;

    @Autowired
    private ProntuarioRepository prontuarioRepository;

    @Autowired
    private ProntuarioModeloRepository prontuarioModeloRepository;

    @BeforeEach
    void setUp() {
        evolucaoRepository.deleteAll();
        prontuarioRepository.deleteAll();
        prontuarioModeloRepository.deleteAll();
        glosaRepository.deleteAll();
        guiaRepository.deleteAll();
        loteRepository.deleteAll();
        faturamentoRepository.deleteAll();
        lancamentoRepository.deleteAll();
        folhaRepository.deleteAll();
        atendimentoRepository.deleteAll();
        terapeutaRepository.deleteAll();
        especialidadeRepository.deleteAll();
    }

    @Test
    void deveCriarTerapeuta() throws Exception {
        String json = """
            {
                "nome": "Ana Fisio",
                "cpf": "11111111111",
                "registroConselho": "CREFITO-123",
                "telefone": "27999999999",
                "email": "ana@clinica.com",
                "tipoContrato": "PJ",
                "valorPorSessao": 150.00,
                "dataPagamento": "DIA_5"
            }
            """;

        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.nome").value("Ana Fisio"))
            .andExpect(jsonPath("$.registroConselho").value("CREFITO-123"))
            .andExpect(jsonPath("$.tipoContrato").value("PJ"))
            .andExpect(jsonPath("$.valorPorSessao").value(150.00))
            .andExpect(jsonPath("$.dataPagamento").value("DIA_5"))
            .andExpect(jsonPath("$.ativo").value(true));
    }

    @Test
    void deveCriarTerapeutaComDadosBancarios() throws Exception {
        String json = """
            {
                "nome": "Ana Fisio",
                "cpf": "11111111111",
                "valorPorSessao": 150.00,
                "dadosBancarios": {
                    "banco": "Itau",
                    "agencia": "1234",
                    "conta": "56789-0",
                    "tipoConta": "CORRENTE",
                    "pix": "ana@email.com"
                }
            }
            """;

        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.dadosBancarios.banco").value("Itau"))
            .andExpect(jsonPath("$.dadosBancarios.agencia").value("1234"))
            .andExpect(jsonPath("$.dadosBancarios.pix").value("ana@email.com"));
    }

    @Test
    void deveCriarTerapeutaComEspecialidades() throws Exception {
        Especialidade fisio = especialidadeRepository.save(Especialidade.builder().nome("Fisioterapia").build());
        Especialidade pilates = especialidadeRepository.save(Especialidade.builder().nome("Pilates").build());

        String json = String.format("""
            {
                "nome": "Ana Fisio",
                "cpf": "11111111111",
                "valorPorSessao": 150.00,
                "especialidadeIds": [%d, %d]
            }
            """, fisio.getId(), pilates.getId());

        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.especialidades", hasSize(2)))
            .andExpect(jsonPath("$.especialidades", hasItem("Fisioterapia")))
            .andExpect(jsonPath("$.especialidades", hasItem("Pilates")));
    }

    @Test
    void deveListarTerapeutas() throws Exception {
        criarTerapeutaNoBanco("Ana Fisio", "11111111111");
        criarTerapeutaNoBanco("Bruno Fisio", "22222222222");

        mockMvc.perform(get("/api/terapeutas"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void deveBuscarTerapeutaPorId() throws Exception {
        Terapeuta t = criarTerapeutaNoBanco("Ana Fisio", "11111111111");

        mockMvc.perform(get("/api/terapeutas/" + t.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Ana Fisio"));
    }

    @Test
    void deveRetornar404ParaIdInexistente() throws Exception {
        mockMvc.perform(get("/api/terapeutas/9999"))
            .andExpect(status().isNotFound());
    }

    @Test
    void deveAtualizarTerapeuta() throws Exception {
        Terapeuta t = criarTerapeutaNoBanco("Ana Fisio", "11111111111");

        String json = """
            {
                "nome": "Ana Silva Fisio",
                "cpf": "11111111111",
                "valorPorSessao": 180.00,
                "tipoContrato": "CLT"
            }
            """;

        mockMvc.perform(put("/api/terapeutas/" + t.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Ana Silva Fisio"))
            .andExpect(jsonPath("$.valorPorSessao").value(180.00))
            .andExpect(jsonPath("$.tipoContrato").value("CLT"));
    }

    @Test
    void deveRejeitarNomeVazio() throws Exception {
        String json = """
            {
                "nome": "",
                "cpf": "11111111111",
                "valorPorSessao": 150.00
            }
            """;

        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarCpfInvalido() throws Exception {
        String json = """
            {
                "nome": "Ana Fisio",
                "cpf": "123",
                "valorPorSessao": 150.00
            }
            """;

        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarSemValorSessao() throws Exception {
        String json = """
            {
                "nome": "Ana Fisio",
                "cpf": "11111111111"
            }
            """;

        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    // --- Helper ---

    private Terapeuta criarTerapeutaNoBanco(String nome, String cpf) {
        return terapeutaRepository.save(Terapeuta.builder()
            .nome(nome)
            .cpf(cpf)
            .valorPorSessao(new BigDecimal("150.00"))
            .build());
    }
}
