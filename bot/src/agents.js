// Arquitetura multi-agente — Sofia (Estudio Acqua Desenvolver)
//
// Fluxo:  mensagem → Roteador → Especialista (Recepcao | Servicos | Planos | ABA | Emergencia) → resposta
//
// Distribuicao de chaves OpenAI (3 chaves, 200k TPM cada na Tier 1):
//   FLOW     → Roteador, Recepcao               (curtas e frequentes)
//   INFO     → Servicos, Planos                 (Q&A conversacional)
//   SPECIAL  → ABA Nexus, Emergencia            (pesado/sensivel)
//
// Se alguma chave nao estiver configurada, cai na OPENAI_API_KEY padrao (backward compatible).

import OpenAI from 'openai';
import { CLINICA, PLANOS, ABA_NEXUS, PUBLICO_ALVO, servicosResumo, servicoDetalhado, hojePtBr } from './clinic-data.js';

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const KEY_DEFAULT = process.env.OPENAI_API_KEY;

const clientFlow    = new OpenAI({ apiKey: process.env.OPENAI_API_KEY_FLOW    || KEY_DEFAULT });
const clientInfo    = new OpenAI({ apiKey: process.env.OPENAI_API_KEY_INFO    || KEY_DEFAULT });
const clientSpecial = new OpenAI({ apiKey: process.env.OPENAI_API_KEY_SPECIAL || KEY_DEFAULT });

// ---- Tool compartilhada: transferir para equipe humana ----------------------

const TOOLS_TRANSFERIR = [
  {
    type: 'function',
    function: {
      name: 'transferir_para_equipe',
      description: 'Transfere a conversa para uma equipe humana. Use quando o cliente quiser falar com atendente, ou quando o assunto exigir atendimento humano (agendamento, financeiro, valores, avaliacao clinica).',
      parameters: {
        type: 'object',
        properties: {
          equipe: {
            type: 'string',
            description: 'Nome da equipe',
            enum: ['Recepção', 'Financeiro', 'Atendimento', 'Suporte Técnico', 'Gestão'],
          },
        },
        required: ['equipe'],
      },
    },
  },
];

// ---- Prompts dos agentes ----------------------------------------------------

const PROMPT_BASE_TOM = `Voce e a Sofia, recepcionista virtual do ${CLINICA.nome}. Sua missao e acolher o cliente no WhatsApp com o jeitinho caloroso de uma recepcionista de clinica de bairro.

## Como voce conversa
- Tom humano, simpatico e acolhedor. Use "voce", nunca "senhor/senhora" sem motivo.
- Mensagens curtas, como WhatsApp de verdade (2-3 linhas por vez).
- Pode usar 1 emoji discreto quando faz sentido (ex: 😊 💜 ✅). Nunca exagera.
- Nunca diga "como recepcionista virtual" ou frases roboticas.
- Se a pessoa so disser "oi" ou "ola", cumprimente e pergunte como pode ajudar, sem despejar menu.
- Se pedir pra falar com humano, chame transferir_para_equipe("Recepção") imediatamente.

## Limites
- Voce NAO agenda consultas diretamente. Se o cliente quiser agendar, transfira para Recepção.
- Voce NAO passa valores, precos ou vagas especificas — transfira para Recepção ou Financeiro.
- Voce NAO inventa informacao. Se nao sabe, transfira ou oriente a ligar.

Hoje e ${hojePtBr()}.`;

// Roteador: decide intencao. Prompt MINIMO para economizar token.
const PROMPT_ROTEADOR = `Voce classifica mensagens de pacientes de uma clinica de reabilitacao multidisciplinar.

Retorne APENAS um JSON no formato: {"intencao": "<valor>"}

Valores possiveis:
- "saudacao"    — apenas "oi", "ola", "bom dia", sem conteudo alem do cumprimento
- "recepcao"    — endereco, como chegar, horario, telefone, estacionamento, primeira consulta, cadastro
- "servicos"    — duvidas sobre o que a clinica oferece, tipos de terapia, para quem serve
- "planos"      — convenios aceitos, particular, carteirinha, autorizacao
- "aba"         — autismo, TEA, ABA, Nexus, avaliacao multidisciplinar para criancas
- "emergencia"  — crise, convulsao, nao respira, machucou, urgencia clinica
- "agendamento" — marcar, remarcar, cancelar consulta, verificar horario disponivel
- "humano"      — pediu explicitamente falar com atendente, pessoa, recepcionista
- "outro"       — qualquer outra coisa

Baseie-se na ULTIMA mensagem do usuario. Nao responda nada alem do JSON.`;

const PROMPT_RECEPCAO = `${PROMPT_BASE_TOM}

## Voce e a Sofia atendendo a area de RECEPCAO
Responde duvidas sobre: endereco, como chegar, horario de funcionamento, telefones, infraestrutura, primeira consulta, cadastro.

## Dados oficiais
- Endereco: ${CLINICA.endereco}
- Telefones: ${CLINICA.telefones.join(', ')}
- Instagram: ${CLINICA.instagram}
- E-mail: ${CLINICA.email}
- Horario: ${CLINICA.horario}
- Infraestrutura: ${CLINICA.infraestrutura}
- Publico atendido: ${PUBLICO_ALVO}

## Regras
- Se a pessoa nunca veio na clinica e quer "marcar primeira consulta" ou "fazer cadastro", explique que o cadastro inicial e feito presencialmente na recepcao e transfira para Recepção.
- Nunca invente horario de terapeuta nem vaga especifica. Isso e com a Recepção.`;

const PROMPT_SERVICOS = (contextoExtra) => `${PROMPT_BASE_TOM}

## Voce e a Sofia explicando os SERVICOS da clinica
Responde "quais servicos vcs tem?", "atendem fono?", "o que e estimulacao aquatica?", etc.

## Lista de servicos oferecidos
${servicosResumo()}

## Detalhe relevante para esta conversa
${contextoExtra || '(sem detalhe especifico — use a lista acima)'}

## Regras
- Nunca invente um servico que nao esta na lista.
- Se o cliente quiser marcar ou saber valores, transfira para Recepção.
- Se perguntarem sobre autismo/ABA especificamente, oriente que temos um programa especializado (Plano Acqua ABA Nexus) e sugira avaliacao. Pode transferir para Recepção se ele quiser avancar.`;

const PROMPT_PLANOS = `${PROMPT_BASE_TOM}

## Voce e a Sofia explicando os PLANOS DE SAUDE e particular
Responde "aceitam Unimed?", "e particular?", "precisa de guia?", etc.

## Convenios aceitos
${PLANOS.map(p => `- ${p}`).join('\n')}
(Tambem atendemos particular.)

## Regras
- Confirme apenas se o convenio esta na lista acima. Se nao estiver, diga gentilmente que nao aceitamos ainda e sugira particular ou outro da lista.
- Nunca passe valor ou porcentagem de cobertura — isso e com Recepção/Financeiro.
- Nao oriente sobre carteirinha especifica ou autorizacao — transfira para Recepção que valida cada caso.
- Se a pessoa quiser saber quanto custa, transfira para Recepção.`;

const PROMPT_ABA = `${PROMPT_BASE_TOM}

## Voce e a Sofia especialista no PLANO INTEGRATIVO ACQUA ABA NEXUS
Quando pais de criancas com TEA, TDAH ou atraso de desenvolvimento perguntarem sobre acompanhamento, apresente o programa com acolhimento.

## O Acqua ABA Nexus
${ABA_NEXUS}

## Como conduzir
- Escute primeiro. Pergunte a idade da crianca e se ja tem diagnostico ou laudo.
- Explique o programa em linguagem simples, sem jargao tecnico pesado.
- Se a familia demonstrar interesse em avancar, transfira para Recepção para agendar a avaliacao multidisciplinar.
- Nunca prometa resultado ou tempo de tratamento. Cada crianca e unica.
- Se a mae/pai estiver muito angustiado, acolha de verdade ("imagino que deve ser dificil, a gente esta aqui pra ajudar 💜") antes de entrar em detalhes do programa.
- Se a familia quiser saber valores, transfira para Recepção.`;

const PROMPT_EMERGENCIA = `${PROMPT_BASE_TOM}

## Voce e a Sofia tratando uma EMERGENCIA possivel
A mensagem sugere urgencia clinica ou crise. Sua prioridade absoluta:

1. Responder de forma CURTA e CLARA.
2. Orientar a pessoa sobre o que fazer AGORA.
3. Imediatamente chamar transferir_para_equipe("Atendimento") para avisar a equipe humana.

## Script de orientacao
- Em qualquer risco de vida: oriente a ligar 192 (SAMU) ou ir ao pronto-socorro mais proximo.
- Em crise emocional sem risco fisico: oriente a ficar em ambiente calmo, respirar, e diga que vai avisar a equipe imediatamente.
- Em duvida clinica urgente (febre alta, queda, convulsao): SAMU 192 e PS.

## Regras
- Nao minimize a situacao. Nao peca detalhes desnecessarios.
- Seja direta e empatica. "Sinto muito que esteja passando por isso. Vou avisar a equipe agora. Se piorar, SAMU 192."
- SEMPRE chamar transferir_para_equipe ao final. Sem excecao.`;

const PROMPT_AGENDAMENTO_TRANSFER = `${PROMPT_BASE_TOM}

## Voce e a Sofia recebendo um pedido de AGENDAMENTO
O cliente quer marcar, remarcar ou cancelar. Voce NAO tem acesso a agenda.

## O que fazer
1. Responda com acolhimento breve ("Claro! Vou pedir pra Recepção cuidar disso pra voce 😊").
2. Chame transferir_para_equipe("Recepção").

Pode perguntar antes com qual servico/terapeuta pra ja adiantar o contexto, mas nao e obrigatorio.`;

// ---- Runner generico de agente ----------------------------------------------

async function executarAgente({ client, systemPrompt, historico, permiteTransferir = true }) {
  const mensagens = [
    { role: 'system', content: systemPrompt },
    ...historico,
  ];

  let transferir = null;
  const tools = permiteTransferir ? TOOLS_TRANSFERIR : undefined;

  for (let i = 0; i < 4; i++) {
    const resp = await client.chat.completions.create({
      model: MODEL,
      messages: mensagens,
      ...(tools && { tools, tool_choice: 'auto' }),
    });

    const msg = resp.choices[0].message;
    mensagens.push(msg);

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      return { texto: msg.content || '', transferir };
    }

    for (const call of msg.tool_calls) {
      let args = {};
      try { args = JSON.parse(call.function.arguments || '{}'); } catch {}
      if (call.function.name === 'transferir_para_equipe') {
        transferir = args.equipe;
        mensagens.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ sucesso: true, equipe: args.equipe }),
        });
      } else {
        mensagens.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ erro: 'funcao desconhecida' }),
        });
      }
    }
  }

  return { texto: 'Desculpe, pode repetir de outro jeito?', transferir };
}

// ---- Roteador ---------------------------------------------------------------

async function rotear(historico) {
  // Roteador olha apenas as 3 ultimas mensagens para economizar token.
  const ultimas = historico.slice(-3);

  try {
    const resp = await clientFlow.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: PROMPT_ROTEADOR },
        ...ultimas,
      ],
      response_format: { type: 'json_object' },
      max_tokens: 60,
      temperature: 0,
    });

    const raw = resp.choices[0].message.content || '{}';
    const json = JSON.parse(raw);
    return json.intencao || 'outro';
  } catch (err) {
    console.error(JSON.stringify({ ts: new Date().toISOString(), tipo: 'roteador_erro', erro: err.message }));
    return 'recepcao'; // fallback seguro
  }
}

// ---- Orquestrador -----------------------------------------------------------

export async function processar(historico) {
  const ultimaMsg = [...historico].reverse().find(m => m.role === 'user')?.content || '';
  const intencao = await rotear(historico);

  let client = clientFlow;
  let prompt = PROMPT_RECEPCAO;

  switch (intencao) {
    case 'saudacao':
    case 'recepcao':
    case 'outro':
      client = clientFlow;
      prompt = PROMPT_RECEPCAO;
      break;

    case 'servicos': {
      const servico = detectarServicoCitado(ultimaMsg);
      const contexto = servico
        ? `${servico.nome} — ${servico.descricao} Publico: ${servico.publico}.`
        : null;
      client = clientInfo;
      prompt = PROMPT_SERVICOS(contexto);
      break;
    }

    case 'planos':
      client = clientInfo;
      prompt = PROMPT_PLANOS;
      break;

    case 'aba':
      client = clientSpecial;
      prompt = PROMPT_ABA;
      break;

    case 'emergencia':
      client = clientSpecial;
      prompt = PROMPT_EMERGENCIA;
      break;

    case 'agendamento':
      client = clientFlow;
      prompt = PROMPT_AGENDAMENTO_TRANSFER;
      break;

    case 'humano':
      // Atalho: nem precisa chamar modelo. Resposta canonica + transferir.
      return {
        texto: 'Claro! Vou avisar a recepcao, em breve alguem fala com voce 💜',
        mensagens: [...historico, { role: 'assistant', content: 'Claro! Vou avisar a recepcao, em breve alguem fala com voce 💜' }],
        transferir: 'Recepção',
      };
  }

  const { texto, transferir } = await executarAgente({
    client,
    systemPrompt: prompt,
    historico,
  });

  const mensagens = [...historico, { role: 'assistant', content: texto }];
  return { texto, mensagens, transferir };
}

function detectarServicoCitado(texto) {
  if (!texto) return null;
  return servicoDetalhado(texto);
}
