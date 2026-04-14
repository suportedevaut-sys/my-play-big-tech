package com.clinicakarine.prontuarios;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.atendimentos.repository.AtendimentoRepository;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.payroll.repository.FolhaPagamentoRepository;
import com.clinicakarine.prontuarios.model.CampoModelo;
import com.clinicakarine.prontuarios.model.Evolucao;
import com.clinicakarine.prontuarios.model.Prontuario;
import com.clinicakarine.prontuarios.model.ProntuarioModelo;
import com.clinicakarine.prontuarios.repository.EvolucaoRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioModeloRepository;
import com.clinicakarine.prontuarios.repository.ProntuarioRepository;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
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
class ProntuarioApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ProntuarioRepository prontuarioRepository;
    @Autowired private ProntuarioModeloRepository modeloRepository;
    @Autowired private EvolucaoRepository evolucaoRepository;
    @Autowired private PacienteRepository pacienteRepository;
    @Autowired private TerapeutaRepository terapeutaRepository;
    @Autowired private ColaboradorRepository colaboradorRepository;
    @Autowired private EspecialidadeRepository especialidadeRepository;
    @Autowired private AtendimentoRepository atendimentoRepository;
    @Autowired private GlosaRepository glosaRepository;
    @Autowired private GuiaTISSRepository guiaRepository;
    @Autowired private LoteTISSRepository loteRepository;
    @Autowired private FaturamentoPlanoRepository faturamentoRepository;
    @Autowired private LancamentoRepository lancamentoRepository;
    @Autowired private FolhaPagamentoRepository folhaRepository;

    private Paciente paciente;
    private Terapeuta terapeuta;
    private Especialidade especialidade;

    @BeforeEach
    void setUp() {
        evolucaoRepository.deleteAll();
        prontuarioRepository.deleteAll();
        modeloRepository.deleteAll();
        glosaRepository.deleteAll();
        guiaRepository.deleteAll();
        loteRepository.deleteAll();
        faturamentoRepository.deleteAll();
        lancamentoRepository.deleteAll();
        folhaRepository.deleteAll();
        atendimentoRepository.deleteAll();
        colaboradorRepository.deleteAll();
        pacienteRepository.deleteAll();
        terapeutaRepository.deleteAll();
        especialidadeRepository.deleteAll();

        especialidade = especialidadeRepository.save(
            Especialidade.builder().nome("Fisioterapia").build());

        paciente = pacienteRepository.save(Paciente.builder()
            .nome("Maria Silva")
            .cpf("12345678901")
            .telefone("11999999999")
            .email("maria@email.com")
            .dataNascimento(LocalDate.of(1990, 5, 15))
            .build());

        terapeuta = terapeutaRepository.save(Terapeuta.builder()
            .nome("Dr. Ana")
            .cpf("11122233344")
            .registroConselho("CREFITO-123")
            .telefone("11988888888")
            .email("ana@email.com")
            .build());
    }

    // --- Modelos ---

    @Test
    void deveCriarModelo() throws Exception {
        String json = """
            {
                "nome": "Prontuario Fisio",
                "especialidadeId": %d,
                "campos": [
                    {"nome": "diagnostico", "label": "Diagnostico", "tipo": "TEXTO", "obrigatorio": true, "ordem": 1},
                    {"nome": "escala_dor", "label": "Escala de dor", "tipo": "NUMERO", "obrigatorio": false, "ordem": 2}
                ]
            }
            """.formatted(especialidade.getId());

        mockMvc.perform(post("/api/prontuarios/modelos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.nome").value("Prontuario Fisio"))
            .andExpect(jsonPath("$.especialidadeNome").value("Fisioterapia"))
            .andExpect(jsonPath("$.campos", hasSize(2)))
            .andExpect(jsonPath("$.campos[0].nome").value("diagnostico"))
            .andExpect(jsonPath("$.campos[0].obrigatorio").value(true))
            .andExpect(jsonPath("$.campos[1].tipo").value("NUMERO"));
    }

    @Test
    void deveListarModelos() throws Exception {
        criarModelo();

        mockMvc.perform(get("/api/prontuarios/modelos"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].especialidadeNome").value("Fisioterapia"));
    }

    @Test
    void deveBuscarModeloPorEspecialidade() throws Exception {
        criarModelo();

        mockMvc.perform(get("/api/prontuarios/modelos/especialidade/" + especialidade.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Prontuario Fisio"))
            .andExpect(jsonPath("$.campos", hasSize(2)));
    }

    @Test
    void deveAtualizarModelo() throws Exception {
        ProntuarioModelo modelo = criarModelo();

        String json = """
            {
                "nome": "Prontuario Fisio v2",
                "especialidadeId": %d,
                "campos": [
                    {"nome": "diagnostico", "label": "Diagnostico clinico", "tipo": "TEXTAREA", "obrigatorio": true, "ordem": 1}
                ]
            }
            """.formatted(especialidade.getId());

        mockMvc.perform(put("/api/prontuarios/modelos/" + modelo.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.nome").value("Prontuario Fisio v2"))
            .andExpect(jsonPath("$.campos", hasSize(1)))
            .andExpect(jsonPath("$.campos[0].tipo").value("TEXTAREA"));
    }

    @Test
    void deveRejeitarModeloDuplicadoPorEspecialidade() throws Exception {
        criarModelo();

        String json = """
            {
                "nome": "Outro Prontuario",
                "especialidadeId": %d,
                "campos": []
            }
            """.formatted(especialidade.getId());

        mockMvc.perform(post("/api/prontuarios/modelos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error").value("Ja existe um modelo para esta especialidade"));
    }

    // --- Prontuarios ---

    @Test
    void deveAbrirProntuario() throws Exception {
        criarModelo();

        String json = """
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "especialidadeId": %d,
                "avaliacaoInicial": "Paciente com dor lombar cronica"
            }
            """.formatted(paciente.getId(), terapeuta.getId(), especialidade.getId());

        mockMvc.perform(post("/api/prontuarios")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.pacienteNome").value("Maria Silva"))
            .andExpect(jsonPath("$.terapeutaNome").value("Dr. Ana"))
            .andExpect(jsonPath("$.especialidadeNome").value("Fisioterapia"))
            .andExpect(jsonPath("$.status").value("ABERTO"))
            .andExpect(jsonPath("$.avaliacaoInicial").value("Paciente com dor lombar cronica"))
            .andExpect(jsonPath("$.modeloId").isNotEmpty());
    }

    @Test
    void deveAbrirProntuarioSemModelo() throws Exception {
        Especialidade outra = especialidadeRepository.save(
            Especialidade.builder().nome("Pilates").build());

        String json = """
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "especialidadeId": %d
            }
            """.formatted(paciente.getId(), terapeuta.getId(), outra.getId());

        mockMvc.perform(post("/api/prontuarios")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.modeloId").doesNotExist())
            .andExpect(jsonPath("$.status").value("ABERTO"));
    }

    @Test
    void deveRejeitarProntuarioDuplicadoAberto() throws Exception {
        criarProntuario();

        String json = """
            {
                "pacienteId": %d,
                "terapeutaId": %d,
                "especialidadeId": %d
            }
            """.formatted(paciente.getId(), terapeuta.getId(), especialidade.getId());

        mockMvc.perform(post("/api/prontuarios")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error").value("Paciente ja possui prontuario aberto nesta especialidade"));
    }

    @Test
    void deveListarProntuariosPorPaciente() throws Exception {
        criarProntuario();

        mockMvc.perform(get("/api/prontuarios/paciente/" + paciente.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].pacienteNome").value("Maria Silva"));
    }

    @Test
    void deveListarProntuariosPorTerapeuta() throws Exception {
        criarProntuario();

        mockMvc.perform(get("/api/prontuarios/terapeuta/" + terapeuta.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].terapeutaNome").value("Dr. Ana"));
    }

    @Test
    void deveBuscarProntuarioPorId() throws Exception {
        Prontuario p = criarProntuario();

        mockMvc.perform(get("/api/prontuarios/" + p.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(p.getId()))
            .andExpect(jsonPath("$.status").value("ABERTO"));
    }

    @Test
    void deveFecharProntuarioComAlta() throws Exception {
        Prontuario p = criarProntuario();

        mockMvc.perform(put("/api/prontuarios/" + p.getId() + "/fechar?status=ALTA"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ALTA"));

        Prontuario atualizado = prontuarioRepository.findById(p.getId()).orElseThrow();
        assertThat(atualizado.getStatus()).isEqualTo(Prontuario.Status.ALTA);
    }

    @Test
    void deveFecharProntuarioComEncerrado() throws Exception {
        Prontuario p = criarProntuario();

        mockMvc.perform(put("/api/prontuarios/" + p.getId() + "/fechar?status=ENCERRADO"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ENCERRADO"));
    }

    @Test
    void naoDeveFecharProntuarioJaFechado() throws Exception {
        Prontuario p = criarProntuario();
        p.setStatus(Prontuario.Status.ALTA);
        prontuarioRepository.save(p);

        mockMvc.perform(put("/api/prontuarios/" + p.getId() + "/fechar?status=ENCERRADO"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error").value("Prontuario nao esta aberto"));
    }

    @Test
    void deveRetornar404ParaProntuarioInexistente() throws Exception {
        mockMvc.perform(get("/api/prontuarios/9999"))
            .andExpect(status().isNotFound());
    }

    // --- Evolucoes ---

    @Test
    void deveRegistrarEvolucao() throws Exception {
        Prontuario p = criarProntuario();

        String json = """
            {
                "descricao": "Paciente apresentou melhora na mobilidade",
                "dadosEspecificos": "{\\"escala_dor\\": 3, \\"diagnostico\\": \\"Lombalgia\\"}"
            }
            """;

        mockMvc.perform(post("/api/prontuarios/" + p.getId() + "/evolucoes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.descricao").value("Paciente apresentou melhora na mobilidade"))
            .andExpect(jsonPath("$.dadosEspecificos").isNotEmpty())
            .andExpect(jsonPath("$.prontuarioId").value(p.getId()))
            .andExpect(jsonPath("$.dataRegistro").isNotEmpty());
    }

    @Test
    void deveRegistrarEvolucaoVinculadaAAtendimento() throws Exception {
        Prontuario p = criarProntuario();

        Atendimento atendimento = atendimentoRepository.save(Atendimento.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .dataHora(LocalDateTime.now())
            .status(Atendimento.Status.REALIZADO)
            .build());

        String json = """
            {
                "atendimentoId": %d,
                "descricao": "Evolucao da sessao"
            }
            """.formatted(atendimento.getId());

        mockMvc.perform(post("/api/prontuarios/" + p.getId() + "/evolucoes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.atendimentoId").value(atendimento.getId()));
    }

    @Test
    void deveListarEvolucoes() throws Exception {
        Prontuario p = criarProntuario();

        evolucaoRepository.save(Evolucao.builder()
            .prontuario(p).descricao("Evolucao 1").build());
        evolucaoRepository.save(Evolucao.builder()
            .prontuario(p).descricao("Evolucao 2").build());

        mockMvc.perform(get("/api/prontuarios/" + p.getId() + "/evolucoes"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void naoDeveRegistrarEvolucaoEmProntuarioFechado() throws Exception {
        Prontuario p = criarProntuario();
        p.setStatus(Prontuario.Status.ALTA);
        prontuarioRepository.save(p);

        String json = """
            {
                "descricao": "Tentativa de evolucao"
            }
            """;

        mockMvc.perform(post("/api/prontuarios/" + p.getId() + "/evolucoes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error").value("Prontuario nao esta aberto para novas evolucoes"));
    }

    // --- Seguranca ---

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void deveNegarAcessoParaRecepcao() throws Exception {
        mockMvc.perform(get("/api/prontuarios/paciente/1"))
            .andExpect(status().isForbidden());
    }

    // --- helpers ---

    private ProntuarioModelo criarModelo() {
        ProntuarioModelo modelo = ProntuarioModelo.builder()
            .nome("Prontuario Fisio")
            .especialidade(especialidade)
            .build();

        CampoModelo c1 = CampoModelo.builder()
            .modelo(modelo).nome("diagnostico").label("Diagnostico")
            .tipo(CampoModelo.TipoCampo.TEXTO).obrigatorio(true).ordem(1).build();
        CampoModelo c2 = CampoModelo.builder()
            .modelo(modelo).nome("escala_dor").label("Escala de dor")
            .tipo(CampoModelo.TipoCampo.NUMERO).obrigatorio(false).ordem(2).build();

        modelo.getCampos().add(c1);
        modelo.getCampos().add(c2);

        return modeloRepository.save(modelo);
    }

    private Prontuario criarProntuario() {
        ProntuarioModelo modelo = criarModelo();
        return prontuarioRepository.save(Prontuario.builder()
            .paciente(paciente)
            .terapeuta(terapeuta)
            .especialidade(especialidade)
            .modelo(modelo)
            .build());
    }
}
