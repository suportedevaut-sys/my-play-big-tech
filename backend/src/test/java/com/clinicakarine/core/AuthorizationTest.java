package com.clinicakarine.core;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthorizationTest {

    @Autowired
    private MockMvc mockMvc;

    // ==================== PACIENTES ====================

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void recepcaoDeveListarPacientes() throws Exception {
        mockMvc.perform(get("/api/pacientes"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaDeveListarPacientes() throws Exception {
        mockMvc.perform(get("/api/pacientes"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "FINANCEIRO")
    void financeiroDeveListarPacientes() throws Exception {
        mockMvc.perform(get("/api/pacientes"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void recepcaoDeveCriarPaciente() throws Exception {
        String json = """
            {
                "nome": "Test Paciente",
                "cpf": "99988877766",
                "telefone": "27999000000"
            }
            """;
        mockMvc.perform(post("/api/pacientes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated());
    }

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaNaoDeveCriarPaciente() throws Exception {
        String json = """
            {
                "nome": "Test Paciente",
                "cpf": "99988877766",
                "telefone": "27999000000"
            }
            """;
        mockMvc.perform(post("/api/pacientes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "FINANCEIRO")
    void financeiroNaoDeveCriarPaciente() throws Exception {
        String json = """
            {
                "nome": "Test Paciente",
                "cpf": "88877766655",
                "telefone": "27999000000"
            }
            """;
        mockMvc.perform(post("/api/pacientes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isForbidden());
    }

    // ==================== TERAPEUTAS ====================

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminDeveCriarTerapeuta() throws Exception {
        String json = """
            {
                "nome": "Auth Test Terapeuta",
                "cpf": "77766655544",
                "valorPorSessao": 150.00
            }
            """;
        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated());
    }

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void recepcaoNaoDeveCriarTerapeuta() throws Exception {
        String json = """
            {
                "nome": "Auth Test Terapeuta",
                "cpf": "77766655544",
                "valorPorSessao": 150.00
            }
            """;
        mockMvc.perform(post("/api/terapeutas")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void recepcaoDeveListarTerapeutas() throws Exception {
        mockMvc.perform(get("/api/terapeutas"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaNaoDeveListarTerapeutas() throws Exception {
        mockMvc.perform(get("/api/terapeutas"))
            .andExpect(status().isForbidden());
    }

    // ==================== PLANOS ====================

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminDeveCriarPlano() throws Exception {
        String json = """
            {
                "nome": "Auth Test Plano",
                "prazoFaturamentoDia": 15,
                "prazoPagamentoDias": 30
            }
            """;
        mockMvc.perform(post("/api/planos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated());
    }

    @Test
    @WithMockUser(roles = "FINANCEIRO")
    void financeiroNaoDeveCriarPlano() throws Exception {
        String json = """
            {
                "nome": "Auth Test Plano",
                "prazoFaturamentoDia": 15,
                "prazoPagamentoDias": 30
            }
            """;
        mockMvc.perform(post("/api/planos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "FINANCEIRO")
    void financeiroDeveListarPlanos() throws Exception {
        mockMvc.perform(get("/api/planos"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaNaoDeveListarPlanos() throws Exception {
        mockMvc.perform(get("/api/planos"))
            .andExpect(status().isForbidden());
    }

    // ==================== FINANCEIRO ====================

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminDeveAcessarFinanceiro() throws Exception {
        mockMvc.perform(get("/api/financeiro/lancamentos"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "FINANCEIRO")
    void financeiroDeveAcessarLancamentos() throws Exception {
        mockMvc.perform(get("/api/financeiro/lancamentos"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void recepcaoNaoDeveAcessarFinanceiro() throws Exception {
        mockMvc.perform(get("/api/financeiro/lancamentos"))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaNaoDeveAcessarFinanceiro() throws Exception {
        mockMvc.perform(get("/api/financeiro/lancamentos"))
            .andExpect(status().isForbidden());
    }

    // ==================== PAYROLL ====================

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminDeveAcessarPayroll() throws Exception {
        mockMvc.perform(get("/api/payroll/2026-04"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "FINANCEIRO")
    void financeiroDeveAcessarPayroll() throws Exception {
        mockMvc.perform(get("/api/payroll/2026-04"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "RECEPCAO")
    void recepcaoNaoDeveAcessarPayroll() throws Exception {
        mockMvc.perform(get("/api/payroll/2026-04"))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaNaoDeveAcessarPayroll() throws Exception {
        mockMvc.perform(get("/api/payroll/2026-04"))
            .andExpect(status().isForbidden());
    }

    // ==================== ATENDIMENTOS ====================

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaDeveVerAgendaHoje() throws Exception {
        mockMvc.perform(get("/api/atendimentos/hoje"))
            .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "TERAPEUTA")
    void terapeutaNaoDeveAgendar() throws Exception {
        String json = """
            {
                "pacienteId": 1,
                "terapeutaId": 1,
                "procedimentoId": 1,
                "planoSaudeId": 1,
                "dataHora": "2026-04-15T10:00:00"
            }
            """;
        mockMvc.perform(post("/api/atendimentos")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "FINANCEIRO")
    void financeiroDeveListarAtendimentos() throws Exception {
        mockMvc.perform(get("/api/atendimentos"))
            .andExpect(status().isOk());
    }

    // ==================== SEM AUTENTICACAO ====================

    @Test
    void semAutenticacaoDeveRetornar403() throws Exception {
        mockMvc.perform(get("/api/pacientes"))
            .andExpect(status().isForbidden());
    }

    @Test
    void loginDeveSerPublico() throws Exception {
        String json = """
            {
                "email": "naoexiste@test.com",
                "password": "qualquer"
            }
            """;
        // Endpoint é público — credencial errada retorna 401, não 403
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isUnauthorized());
    }
}
