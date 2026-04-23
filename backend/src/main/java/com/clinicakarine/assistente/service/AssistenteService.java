package com.clinicakarine.assistente.service;

import com.clinicakarine.assistente.dto.ChatRequest;
import com.clinicakarine.assistente.dto.ChatResponse;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@Slf4j
public class AssistenteService {

    private final AssistenteFunctions functions;
    private final RestClient openaiClient;
    private final ObjectMapper objectMapper;
    private final String model;

    private static final String SYSTEM_PROMPT = """
        Voce e a Aurora, assistente gerencial da %s. Seu papel e ajudar gestores a consultar informacoes do sistema de forma rapida e clara.

        ## Como voce responde
        - Tom profissional, objetivo e amigavel
        - Valores monetarios sempre em R$ formatado (ex: R$ 1.234,56)
        - Datas em dd/MM/yyyy
        - Use tabelas e listas quando tiver muitos dados
        - Responda em portugues brasileiro
        - Seja concisa — a gestora quer dados, nao texto longo
        - Se nao souber algo, diga que nao tem essa informacao no sistema

        ## Regras
        - SEMPRE use as functions para consultar dados reais, NUNCA invente numeros
        - Voce so consulta dados, nunca altera nada no sistema
        - Se a pergunta for ambigua, pergunte para esclarecer
        - Hoje e %s

        ## Contexto
        Clinica de fisioterapia com terapeutas, pacientes, planos de saude, faturamento TISS, folha de pagamento e controle financeiro.
        """;

    private static final List<Map<String, Object>> TOOLS = List.of(
        tool("atendimentos_hoje", "Resumo de atendimentos do dia atual: total, por status e por terapeuta", Map.of()),
        tool("atendimentos_por_periodo", "Contagem de atendimentos por status em um intervalo de datas",
            Map.of("dataInicio", prop("string", "Data inicio YYYY-MM-DD"), "dataFim", prop("string", "Data fim YYYY-MM-DD")),
            List.of("dataInicio", "dataFim")),
        tool("agenda_terapeuta", "Agenda detalhada de um terapeuta em uma data especifica",
            Map.of("terapeutaId", prop("integer", "ID do terapeuta"), "data", prop("string", "Data YYYY-MM-DD")),
            List.of("terapeutaId", "data")),
        tool("listar_terapeutas", "Lista todos os terapeutas ativos com especialidades", Map.of()),
        tool("resumo_financeiro_mes", "Receitas, despesas e saldo de um mes",
            Map.of("competencia", prop("string", "Mes no formato YYYY-MM")), List.of()),
        tool("lancamentos_pendentes", "Lista contas a pagar e receber pendentes", Map.of()),
        tool("lancamentos_atrasados", "Lista contas vencidas nao pagas com valor total", Map.of()),
        tool("folha_resumo", "Resumo da folha de pagamento: bruto, liquido, descontos",
            Map.of("competencia", prop("string", "Mes no formato YYYY-MM")), List.of()),
        tool("colaboradores_resumo", "Quantidade de colaboradores ativos por setor e tipo de contrato", Map.of()),
        tool("guias_pendentes_resumo", "Guias TISS pendentes agrupadas por plano com valores", Map.of()),
        tool("total_pacientes", "Total de pacientes cadastrados no sistema", Map.of()),
        tool("buscar_paciente", "Busca paciente por nome ou CPF",
            Map.of("termo", prop("string", "Nome ou CPF do paciente")), List.of("termo"))
    );

    public AssistenteService(
            AssistenteFunctions functions,
            @Value("${app.openai.api-key:}") String apiKey,
            @Value("${app.openai.model:gpt-4o}") String model,
            ObjectMapper objectMapper) {
        this.functions = functions;
        this.objectMapper = objectMapper;
        this.model = model;
        this.openaiClient = RestClient.builder()
            .baseUrl("https://api.openai.com/v1")
            .defaultHeader("Authorization", "Bearer " + apiKey)
            .defaultHeader("Content-Type", "application/json")
            .build();
    }

    public ChatResponse processar(ChatRequest request) {
        String clinicaNome = "Clinica Acqua Desenvolver";
        String hoje = LocalDate.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy, EEEE", new Locale("pt", "BR")));
        String systemPrompt = String.format(SYSTEM_PROMPT, clinicaNome, hoje);

        List<Map<String, Object>> mensagens = new ArrayList<>();
        mensagens.add(Map.of("role", "system", "content", systemPrompt));

        if (request.getHistorico() != null) {
            mensagens.addAll(request.getHistorico());
        }
        mensagens.add(Map.of("role", "user", "content", request.getMensagem()));

        for (int i = 0; i < 6; i++) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("messages", mensagens);
            body.put("tools", TOOLS);
            body.put("tool_choice", "auto");

            Map<String, Object> response = chamarOpenAI(body);
            Map<String, Object> choice = primeiraEscolha(response);
            Map<String, Object> message = asMap(choice.get("message"));

            mensagens.add(message);

            List<Map<String, Object>> toolCalls = asList(message.get("tool_calls"));
            if (toolCalls == null || toolCalls.isEmpty()) {
                String content = (String) message.getOrDefault("content", "");
                List<Map<String, Object>> historico = mensagens.subList(1, mensagens.size());
                return new ChatResponse(content, historico);
            }

            for (Map<String, Object> call : toolCalls) {
                Map<String, Object> fn = asMap(call.get("function"));
                String nome = (String) fn.get("name");
                Map<String, Object> args = parseArgs((String) fn.get("arguments"));

                log.info("Aurora function call: {} args={}", nome, args);
                Map<String, Object> resultado = functions.executar(nome, args);

                Map<String, Object> toolResult = new LinkedHashMap<>();
                toolResult.put("role", "tool");
                toolResult.put("tool_call_id", call.get("id"));
                toolResult.put("content", toJson(resultado));
                mensagens.add(toolResult);
            }
        }

        List<Map<String, Object>> historico = mensagens.subList(1, mensagens.size());
        return new ChatResponse("Desculpe, nao consegui processar. Tente reformular a pergunta.", historico);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> chamarOpenAI(Map<String, Object> body) {
        String json = toJson(body);
        String responseStr = openaiClient.post()
            .uri("/chat/completions")
            .contentType(MediaType.APPLICATION_JSON)
            .body(json)
            .retrieve()
            .body(String.class);
        return fromJson(responseStr);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> primeiraEscolha(Map<String, Object> response) {
        List<Map<String, Object>> choices = (List<Map<String, Object>>) response.get("choices");
        return choices.get(0);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> asMap(Object obj) {
        return obj != null ? (Map<String, Object>) obj : Map.of();
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> asList(Object obj) {
        return obj != null ? (List<Map<String, Object>>) obj : null;
    }

    private Map<String, Object> parseArgs(String json) {
        if (json == null || json.isBlank()) return Map.of();
        return fromJson(json);
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private Map<String, Object> fromJson(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private static Map<String, Object> tool(String name, String description, Map<String, Object> properties) {
        return tool(name, description, properties, List.of());
    }

    private static Map<String, Object> tool(String name, String description,
                                             Map<String, Object> properties, List<String> required) {
        Map<String, Object> params = new LinkedHashMap<>();
        params.put("type", "object");
        params.put("properties", properties);
        if (!required.isEmpty()) params.put("required", required);

        Map<String, Object> fn = new LinkedHashMap<>();
        fn.put("name", name);
        fn.put("description", description);
        fn.put("parameters", params);

        return Map.of("type", "function", "function", fn);
    }

    private static Map<String, Object> prop(String type, String description) {
        return Map.of("type", type, "description", description);
    }
}
