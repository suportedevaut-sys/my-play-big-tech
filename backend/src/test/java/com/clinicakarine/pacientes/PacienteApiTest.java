package com.clinicakarine.pacientes;

import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import com.clinicakarine.tiss.repository.LoteTISSRepository;
import com.clinicakarine.tiss.repository.FaturamentoPlanoRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
class PacienteApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PacienteRepository pacienteRepository;

    @Autowired
    private PlanoSaudeRepository planoSaudeRepository;

    @Autowired
    private PacientePlanoRepository pacientePlanoRepository;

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
        pacienteRepository.deleteAll();
        planoSaudeRepository.deleteAll();
    }

    // --- CRUD ---

    @Test
    void deveCriarPaciente() throws Exception {
        String json = """
            {
                "nome": "Maria Silva",
                "cpf": "12345678901",
                "telefone": "11999999999",
                "email": "maria@email.com",
                "dataNascimento": "1990-01-15"
            }
            """;

        mockMvc.perform(post("/api/pacientes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.nome").value("Maria Silva"))
            .andExpect(jsonPath("$.cpf").value("12345678901"))
            .andExpect(jsonPath("$.statusFinanceiro").value("EM_DIA"))
            .andExpect(jsonPath("$.ativo").value(true));
    }

    @Test
    void deveListarPacientes() throws Exception {
        criarPacienteNoBanco("Maria Silva", "12345678901");
        criarPacienteNoBanco("Joao Santos", "12345678902");

        mockMvc.perform(get("/api/pacientes"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void deveBuscarPacientePorId() throws Exception {
        Paciente p = criarPacienteNoBanco("Maria Silva", "12345678901");

        mockMvc.perform(get("/api/pacientes/" + p.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Maria Silva"));
    }

    @Test
    void deveRetornar404ParaIdInexistente() throws Exception {
        mockMvc.perform(get("/api/pacientes/9999"))
            .andExpect(status().isNotFound());
    }

    @Test
    void deveAtualizarPaciente() throws Exception {
        Paciente p = criarPacienteNoBanco("Maria Silva", "12345678901");

        String json = """
            {
                "nome": "Maria Silva Santos",
                "cpf": "12345678901",
                "telefone": "11888888888"
            }
            """;

        mockMvc.perform(put("/api/pacientes/" + p.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Maria Silva Santos"))
            .andExpect(jsonPath("$.telefone").value("11888888888"));
    }

    // --- Filtros ---

    @Test
    void deveFiltrarPorNome() throws Exception {
        criarPacienteNoBanco("Maria Silva", "12345678901");
        criarPacienteNoBanco("Maria Santos", "12345678902");
        criarPacienteNoBanco("Joao Pereira", "12345678903");

        mockMvc.perform(get("/api/pacientes").param("nome", "maria"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    // --- Validacao de campos ---

    @Test
    void deveRejeiarCpfInvalido() throws Exception {
        String json = """
            {
                "nome": "Maria Silva",
                "cpf": "123"
            }
            """;

        mockMvc.perform(post("/api/pacientes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarNomeVazio() throws Exception {
        String json = """
            {
                "nome": "",
                "cpf": "12345678901"
            }
            """;

        mockMvc.perform(post("/api/pacientes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    void deveRejeitarSemNome() throws Exception {
        String json = """
            {
                "cpf": "12345678901"
            }
            """;

        mockMvc.perform(post("/api/pacientes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    // --- Endpoint validar ---

    @Test
    void deveValidarPacienteEmDia() throws Exception {
        Paciente p = criarPacienteNoBanco("Maria Silva", "12345678901");

        mockMvc.perform(get("/api/pacientes/" + p.getId() + "/validar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.liberado").value(true))
            .andExpect(jsonPath("$.erros", hasSize(0)));
    }

    @Test
    void deveBloquearPacienteInadimplente() throws Exception {
        Paciente p = criarPacienteNoBanco("Maria Silva", "12345678901");
        p.setStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);
        pacienteRepository.save(p);

        mockMvc.perform(get("/api/pacientes/" + p.getId() + "/validar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.liberado").value(false))
            .andExpect(jsonPath("$.erros", hasSize(1)))
            .andExpect(jsonPath("$.erros[0]", containsString("pagamento pendente")));
    }

    // --- Vincular plano ---

    @Test
    void deveVincularPlanoAoPaciente() throws Exception {
        Paciente p = criarPacienteNoBanco("Maria Silva", "12345678901");
        PlanoSaude plano = planoSaudeRepository.save(PlanoSaude.builder()
            .nome("Unimed")
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(30)
            .build());

        String json = String.format("""
            {
                "planoSaudeId": %d,
                "numeroCarteirinha": "123456789",
                "validadeCarteirinha": "2027-12-31",
                "planoPrincipal": true
            }
            """, plano.getId());

        mockMvc.perform(post("/api/pacientes/" + p.getId() + "/planos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.planoSaudeNome").value("Unimed"))
            .andExpect(jsonPath("$.numeroCarteirinha").value("123456789"))
            .andExpect(jsonPath("$.carteirinhaValida").value(true));
    }

    // --- Helpers ---

    private Paciente criarPacienteNoBanco(String nome, String cpf) {
        return pacienteRepository.save(Paciente.builder()
            .nome(nome)
            .cpf(cpf)
            .telefone("11999999999")
            .email(nome.toLowerCase().replace(" ", "") + "@email.com")
            .dataNascimento(LocalDate.of(1990, 1, 15))
            .build());
    }
}
