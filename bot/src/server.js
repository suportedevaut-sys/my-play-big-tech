import 'dotenv/config';
import express from 'express';
import * as ai from './ai.js';
import * as conversa from './conversation.js';
import { sendMessage, handoff, assignTeam, unassignTeam, downloadAttachment, resolverConversa, postPrivateNote } from './chatwoot.js';
import { transcreverBase64 } from './transcribe.js';
import { registrarNovoLead } from './twenty.js';
import { TOTALPASS_INFO, TOTALPASS_INFO_P2, PLANOS_COBERTURA, planoDetalhado, planosListaGeral, WELLHUB_PASSO_A_PASSO, WELLHUB_PASSO_A_PASSO_P2, WELLHUB_PASSO_A_PASSO_P3 } from './clinic-data.js';

const INATIVIDADE_AVISO_MS = Number(process.env.INATIVIDADE_AVISO_MS || 2 * 60 * 1000);
const INATIVIDADE_FECHA_MS = Number(process.env.INATIVIDADE_FECHA_MS || 3 * 60 * 1000);
const MSG_AVISO_INATIVIDADE = 'Notei que você ficou um tempinho sem responder. Vou encerrar nosso atendimento por aqui — se precisar, é só me chamar de novo que eu atendo na hora 💙';
const MSG_AGUARDANDO_ATENDENTE = 'Já recebi sua mensagem 💙 Por favor, aguarde só um instante que a recepção vai te atender em seguida.';
const MSG_AGRADECIMENTO_SEM_TRANSFERENCIA = 'Por nada! Fico feliz em ajudar. Se precisar de mais alguma informação, é só me chamar por aqui. 💙';
const INTERVALO_MENSAGENS_MS = Number(process.env.INTERVALO_MENSAGENS_MS || 5000);
const RODAPE_TRANSFERENCIA = `Enquanto fazemos o seu direcionamento, que tal acompanhar a gente de perto? Segue o nosso perfil no Instagram @acquadesenvolver para ficar por dentro de todas as novidades e dicas de saúde! 🌟

Ah, e lembre-se: a sua opinião é muito importante para nós. Caso precise, fale sempre com o nosso canal oficial de Ouvidoria pelo e-mail: ouvidoria.acquadesenvolver@gmail.com.`;

function msgAguardando(equipe) {
  const nomes = {
    "Tayna": "a Tayna",
    "Mara Nexus": "a Mara",
    "Recepção": "a recepção",
    "Atendimento": "o atendimento",
    "Pilates": "o Sandro",
  };
  const quem = nomes[equipe] || "nossa equipe";
  return "Já recebi sua mensagem 💙 Por favor, aguarde só um instante que " + quem + " vai te atender em seguida.";
}
const MAX_AVISOS_ESPERA = 2;

const app = express();
app.use(express.json({ limit: '2mb' }));

// Substring match em texto.toLowerCase() — 'transfer' pega transferir/transferido/transferência/etc.
// 'tranfer' pega o typo comum sem o S. 'direcion' pega direcionar/direcionado/etc. 'encaminh' pega encaminhar/encaminhe/etc.
const PALAVRAS_HUMANO = ['atendente', 'humano', 'pessoa', 'recepcao', 'recepcionista', 'falar com alguem', 'falar com', 'transfer', 'tranfer', 'direcion', 'encaminh', 'especialista'];
const INBOX_ID = Number(process.env.CHATWOOT_INBOX_ID || '0');
const SOFIA_USER_ID = Number(process.env.CHATWOOT_SOFIA_USER_ID || '0');

function log(obj) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), ...obj }));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Levenshtein distance — numero minimo de edicoes (insercao, delecao, substituicao) entre 2 strings.
// Usado pra fuzzy match de palavras-chave (piscina, pilates, etc.) tolerante a typos.
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

// Verifica se o texto contem alguma palavra "similar" a uma palavra-alvo (tolerante a typos).
// maxDist default = 2 pra palavras curtas (<=8 chars), 3 pra longas. Pode ser sobrescrito.
// Normaliza acentos (piscina = pisciná), so olha palavras de tamanho similar pra evitar falso-positivo.
function temPalavraSimilar(texto, alvo, maxDist) {
  const semAcento = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const alvoNorm = semAcento(alvo);
  const limite = maxDist != null ? maxDist : (alvoNorm.length <= 8 ? 2 : 3);
  const palavras = semAcento(texto).match(/[a-z]+/g) || [];
  const minLen = Math.max(3, alvoNorm.length - limite);
  const maxLen = alvoNorm.length + limite;
  for (const p of palavras) {
    if (p.length < minLen || p.length > maxLen) continue;
    if (levenshtein(p, alvoNorm) <= limite) return true;
  }
  return false;
}

function temAlgumaPalavraSimilar(texto, alvos, maxDist) {
  return alvos.some(alvo => temPalavraSimilar(texto, alvo, maxDist));
}

function ehMensagemHumano(texto) {
  const t = texto.toLowerCase();
  return PALAVRAS_HUMANO.some(p => t.includes(p))
    || temAlgumaPalavraSimilar(texto, ['atendente', 'humano', 'recepcao', 'recepcionista', 'transferir', 'direcionar', 'encaminhar', 'especialista'], 2);
}

function textoSimples(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function ehTextoTerapiaABA(texto) {
  const t = textoSimples(texto);
  return /\b(aba|tea|autismo|autista|nexus|tdah|transtorno\s+do\s+espectro\s+autista|analise\s+do\s+comportamento)\b/.test(t)
    || temAlgumaPalavraSimilar(t, ['autismo', 'autista', 'nexus'], 2);
}

function contextoSofiaABA(estado) {
  return historicoSofiaContem(estado, [
    'nossa Terapia ABA',
    'Trabalhamos com alguns convênios parceiros',
    'Você está buscando Terapia ABA ou atendimento clínico relacionado ao autismo',
    'Plano Integrativo ABA Acqua Nexus',
    'acolhimento inicial realizado pela nossa Coordenação Clínica',
  ], 12);
}

function querPlanoABA(texto) {
  const t = textoSimples(texto);
  const planoProprio = /\b(nexus|acqua\s+nexus|plano\s+proprio|plano\s+integrativo)\b/.test(t);
  return /\b(plano\s+de\s+saude|planos?\s+de\s+saude|convenio|convenios|conveniado|carteirinha|convênio|convênios|cobertura|bluzz|bluz|meridional|arcelor|funssest|unimed\s+seguros?)\b/.test(t)
    || (!planoProprio && /\b(plano|planos)\b/.test(t))
    || temAlgumaPalavraSimilar(t, ['convenio', 'carteirinha', 'cobertura', 'bluzz', 'meridional', 'arcelor', 'funssest', 'seguros'], 2);
}

function querParticularABA(texto) {
  const t = textoSimples(texto);
  return /\b(particular|particulares|privado|sem\s+plano|valor|valores|preco|precos|quanto|custa|orcamento|pacote|pacotes|nexus|acqua\s+nexus|plano\s+proprio|plano\s+integrativo)\b/.test(t)
    || temAlgumaPalavraSimilar(t, ['particular', 'valores', 'preco', 'orcamento', 'pacote', 'nexus'], 2);
}

function querReembolsoABA(texto) {
  const t = textoSimples(texto);
  return /\b(reembolso|reembolsar|reembolco|reembolso|ressarcimento|nota\s+fiscal)\b/.test(t)
    || temPalavraSimilar(t, 'reembolso', 2);
}

function querAtendimentoClinicoAutismo(texto) {
  const t = textoSimples(texto);
  return /\b(atendimento\s+clinico|clinico|psicologia|psicologo|fono|fonoaudiologia|terapia\s+ocupacional|ocupacional|psicomotricidade|psicopedagogia)\b/.test(t)
    || temAlgumaPalavraSimilar(t, ['psicologia', 'fonoaudiologia', 'ocupacional', 'psicomotricidade', 'psicopedagogia'], 2);
}

function planoABAInformado(texto) {
  const t = textoSimples(texto);
  const planos = [
    { nome: 'Bluzz Saúde', termos: ['bluzz', 'bluz', 'blus'] },
    { nome: 'Saúde Meridional', termos: ['meridional', 'saude meridional'] },
    { nome: 'Arcelor Mittal', termos: ['arcelor', 'arcelor mittal', 'arcelormittal'] },
    { nome: 'Funssest', termos: ['funssest', 'funsest', 'funset'] },
    { nome: 'Unimed Seguros', termos: ['unimed seguros', 'seguros unimed', 'unided seguros', 'unimed seguro'] },
  ];

  for (const plano of planos) {
    if (plano.termos.some(termo => t.includes(termo))) return plano.nome;
  }

  if (temPalavraSimilar(t, 'bluzz', 2)) return 'Bluzz Saúde';
  if (temPalavraSimilar(t, 'meridional', 2)) return 'Saúde Meridional';
  if (temPalavraSimilar(t, 'arcelor', 2)) return 'Arcelor Mittal';
  if (temPalavraSimilar(t, 'funssest', 2)) return 'Funssest';
  if ((temPalavraSimilar(t, 'unimed', 2) || t.includes('unimed') || t.includes('unided'))
      && (temPalavraSimilar(t, 'seguros', 2) || t.includes('seguro'))) return 'Unimed Seguros';

  return null;
}

function planoABANaoAtendido(texto) {
  const t = textoSimples(texto);
  return /\b(nao|não)\b/.test(texto.toLowerCase())
    || /\b(amil|bradesco|sulamerica|sul\s+america|hapvida|notre\s+dame|cassi|geap|postal|nipomed|nova\s+saude|petrobras|unimed)\b/.test(t)
    || temAlgumaPalavraSimilar(t, ['bradesco', 'sulamerica', 'hapvida', 'petrobras', 'unimed'], 2);
}

function temIntencaoOperacional(textoNormalizado) {
  return /\b(sim|claro|pode|aceito|isso|quero|preciso|agendar|agenda|marcar|remarcar|desmarcar|cancelar|consulta|aula|experimental|valor|valores|preco|precos|orcamento|plano|particular|convenio|falar|transfer|direcion|encaminh|manda|mandar|envia|enviar|atendente|humano|recepcao|mara|tayna|sandro|horario|horarios|dia|vaga|disponibilidade|quando|como|onde|qual|duvida|duvidas)\b/.test(textoNormalizado)
    || temAlgumaPalavraSimilar(textoNormalizado, ['agendar', 'remarcar', 'desmarcar', 'cancelar', 'consulta', 'experimental', 'valores', 'preco', 'orcamento', 'particular', 'convenio', 'atendente', 'recepcao', 'horario', 'disponibilidade'], 2);
}

function ehAgradecimentoClaro(texto) {
  const t = textoSimples(texto);
  if (!t || texto.includes('?') || t.length > 80) return false;
  if (temIntencaoOperacional(t)) return false;

  const palavras = t.match(/[a-z0-9]+/g) || [];
  if (palavras.length === 0 || palavras.length > 6) return false;

  const ehPalavraAgradecimento = (p) =>
    /^(obrigad[aoou]?|obg|valeu|vlw|brigad[aoou]?|agradeco)$/.test(p)
    || ['obrigado', 'obrigada', 'brigado', 'brigada', 'agradeco'].some(alvo => levenshtein(p, alvo) <= 2);
  const neutras = new Set(['ok', 'muito', 'muita', 'mesmo', 'mesma', 'viu', 'ta', 'tudo', 'certo', 'beleza', 'show', 'perfeito', 'por', 'pela', 'pelo', 'pelas', 'pelos', 'informacao', 'informacoes', 'explicacao', 'orientacao', 'orientacoes', 'ajuda', 'atencao', 'retorno']);
  const temAgradecimento = palavras.some(ehPalavraAgradecimento);

  return temAgradecimento && palavras.every(p => ehPalavraAgradecimento(p) || neutras.has(p));
}

function ehAgradecimentoOuEncerramentoLeve(texto) {
  const t = textoSimples(texto);
  if (!t) return false;
  if (temIntencaoOperacional(t)) return false;
  if (ehAgradecimentoClaro(texto)) return true;

  const agradecimento = '(?:muito\\s+)?(?:obrigad[aoou]?|obg|valeu|vlw|brigad[aoou]?|agradeco)(?:\\s+(?:mesmo|viu))?';
  return new RegExp(`^${agradecimento}$`).test(t)
    || new RegExp(`^(?:ok|certo|beleza|show|perfeito|entendi|ta\\s+certo)\\s+${agradecimento}$`).test(t)
    || /^(ok|certo|beleza|show|perfeito|entendi|ta\s+certo)$/.test(t);
}

function ehNegacao(texto) {
  const t = textoSimples(texto);
  return /\b(nao|n|negativo|nao quero|n quero|desist|deixa|cancelar|cancela)\b/.test(t);
}

function ehConfirmacaoUsuario(texto) {
  const t = textoSimples(texto);
  if (!t || t.length > 90 || ehNegacao(texto)) return false;

  const confirmacaoCurta = /^(s+i+m+|s+|ss+|claro|clro|craro|pode|pd|pode sim|pode ser|quero|qro|queria|aceito|isso|isso mesmo|ok|okay|okei|blz|beleza|certo|certinho|fechado|fechou|com certeza|por favor|pfv|manda|mande|envia|envie|vamos|bora|positivo|ta bom|t[aá] bom|tudo bem)$/.test(t);
  if (confirmacaoCurta) return true;

  const confirmacaoComAcao = /\b(pode|pd|quero|qro|queria|manda|mande|envia|envie|favor|direcion[a-z]*|encaminh[a-z]*|transfer[a-z]*|chama[a-z]*|passa[a-z]*|falar\s+com|seguir|continuar)\b/.test(t)
    && /\b(me|pra|para|sim|agora|pode|equipe|recepcao|mara|tayna|sandro|atendente|humano|ele|ela|isso)\b/.test(t);

  return confirmacaoComAcao
    || temPalavraSimilar(t, 'claro', 1)
    || temPalavraSimilar(t, 'pode', 1)
    || temPalavraSimilar(t, 'quero', 1);
}

function ehRespostaAgendamento(texto) {
  if (ehNegacao(texto)) return false;
  const t = textoSimples(texto);
  if (!t || t.length > 100) return false;

  const temPeriodoOuDia = /\b(segunda|terca|terça|quarta|quinta|sexta|sabado|sábado|domingo|hoje|amanha|amanhã|manha|manhã|tarde|noite|cedo|qualquer|pode ser|dia)\b/.test(t);
  const horaNumerica = /\b(?:a|as|às|para|por|por volta de|umas?)?\s*(?:[01]?\d|2[0-3])\s*(?:h|hs|hora|horas|:\s*[0-5]\d)?\b/i.test(texto);
  const horaIsolada = /^(?:a|as|às)?\s*(?:[01]?\d|2[0-3])\s*(?:h|hs|hora|horas)?$/i.test(texto.trim());

  return temPeriodoOuDia || horaNumerica || horaIsolada || ehConfirmacaoUsuario(texto);
}

function respostaPareceResumoInterno(texto) {
  if (!texto) return false;
  const linhas = texto.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const marcadorInterno = /^(cliente|motivo|modalidade|hor[aá]rio sugerido|equipe destino|status|telefone|resumo|dados coletados|encaminhamento)\s*:/i;
  const qtdMarcadores = linhas.filter(l => marcadorInterno.test(l)).length;

  return qtdMarcadores >= 2
    || (/cliente\s*:.*\n+motivo\s*:/is.test(texto))
    || (/vou transferir voc[eê]/i.test(texto) && qtdMarcadores >= 1);
}

function mensagemTransferenciaSegura(equipe) {
  const nomes = {
    "Tayna": "a Tayna",
    "Mara Nexus": "a Mara",
    "Recepção": "a recepção",
    "Atendimento": "a equipe de atendimento",
    "Pilates": "o instrutor Sandro",
  };
  const destino = nomes[equipe] || "a equipe responsável";
  return `Perfeito! Vou te direcionar para ${destino} agora. Um momento, por favor... 💙`;
}

function ehAvaliacaoNeuropsicologica(texto) {
  return /\b(avalia[çc][aã]o\s*neuropsicol[oó]gica|avalia[çc][aã]o\s*neuropsi|avalia[çc][aã]o\s*neuro\b|neuropsicol[oó]gica|neuropsic[oó]log[ao]|neuropsi)\b/i.test(texto)
    || temPalavraSimilar(texto, 'neuropsicologica', 2)
    || temPalavraSimilar(texto, 'neuropsicologo', 2);
}

function querPlanoNeuro(texto) {
  return /\b(plano(s)?|conv[êe]nio(s)?|convenio(s)?|quais\s+planos|aceitam|cobertura|cobre|carteirinha|unimed|unided|arcelor|funssest|petrobras|bluzz|seguro(s)?)\b/i.test(texto)
    || temPalavraSimilar(texto, 'convenio', 2)
    || temPalavraSimilar(texto, 'unimed', 2);
}

function querParticularNeuro(texto) {
  return /\b(particular(es)?|privado|sem\s*plano|valor(es)?|pre[çc]o(s)?|quanto|custa|or[çc]amento|pacote(s)?)\b/i.test(texto);
}

function detectarServicoRecente(estado) {
  const assistentes = [...estado.mensagens]
    .reverse()
    .filter(m => m.role === 'assistant' && typeof m.content === 'string')
    .slice(0, 8)
    .map(m => m.content)
    .join('\n');

  const regras = [
    { servico: 'Musculação Terapêutica', padroes: ['Diferente de uma academia convencional', 'Formas de Acesso e Planos'] },
    { servico: 'Hidroginástica', padroes: ['A nossa Hidroginástica é realizada em água aquecida'] },
    { servico: 'Pilates', padroes: ['Aqui no Pilates trabalhamos com atendimento Particular', 'nossas aulas de Pilates aqui na Acqua Desenvolver'] },
    { servico: 'Hidroterapia', padroes: ['A Hidroterapia é uma modalidade terapêutica individualizada'] },
    { servico: 'Estimulação Motora Aquática', padroes: ['A Estimulação Motora Aquática', 'Atividade Aquática Infantil'] },
    { servico: 'Nutrição', padroes: ['investir na sua nutrição', 'atendimento em Nutrição'] },
    { servico: 'Fisioterapia', padroes: ['nosso serviço de fisioterapia'] },
    { servico: 'Terapia Clínica', padroes: ['atendimento clínico será por plano de saúde'] },
    { servico: 'Avaliação Neuropsicológica', padroes: ['realiza a Avaliação Neuropsicológica', 'A Avaliação Neuropsicológica é um processo realizado'] },
    { servico: 'Terapia ABA', padroes: ['nossa Terapia ABA', 'Plano Integrativo ABA Acqua Nexus', 'acolhimento inicial realizado pela nossa Coordenação Clínica'] },
    { servico: 'Terapias Integrativas', padroes: ['Terapias Integrativas', 'Massagem Terapêutica', 'Ventosaterapia'] },
    { servico: 'Natação', padroes: ['Trabalhamos com duas atividades diferentes em nossa piscina'] },
    { servico: 'Wellhub', padroes: ['Sim, atendemos via Wellhub', 'Agendar suas aulas pelo Wellhub'] },
    { servico: 'TotalPass', padroes: ['Ficou clara a explicação', 'TotalPass'] },
    { servico: 'Unimed', padroes: ['nossa cobertura para a Unimed atende ao setor clínico'] },
  ];

  return regras.find(({ padroes }) => padroes.some(p => assistentes.includes(p)))?.servico || null;
}

function ehIntencaoCurtaContextual(texto) {
  const t = textoSimples(texto);
  if (!t || t.length > 70) return false;
  const palavras = t.match(/[a-z0-9]+/g) || [];
  if (palavras.length === 0 || palavras.length > 7) return false;
  return /\b(valor|valores|preco|precos|quanto|custa|orcamento|pacote|pacotes|particular|plano|convenio|agendar|agenda|marcar|horario|horarios|vaga|disponibilidade|wellhub|gympass|totalpass|sim|claro|pode|quero)\b/.test(t)
    || temAlgumaPalavraSimilar(t, ['valores', 'preco', 'orcamento', 'pacote', 'particular', 'plano', 'convenio', 'agendar', 'horario', 'disponibilidade', 'wellhub', 'gympass', 'totalpass'], 2);
}

// Cold open: cliente ja chega perguntando do servico sem dizer "oi" antes.
// Detecta se a Sofia ainda nao falou nada nesta conversa e, se for o caso,
// prepende uma apresentacao curta antes do texto canonico do servico.
// Remove "Ola! " inicial do textoBase pra evitar saudacao duplicada.
function comApresentacao(estado, servicoComArtigo, textoBase) {
  const sofiaJaFalou = estado.mensagens.some(m => m.role === 'assistant');
  if (sofiaJaFalou) return textoBase;
  const intro = `Olá! Que prazer ter você por aqui. 💙 Eu sou a Sofia, assistente virtual da Acqua Desenvolver, e vou te explicar como funciona ${servicoComArtigo}.\n\n`;
  const textoSemOla = textoBase.replace(/^Olá!\s*/, '');
  return intro + textoSemOla;
}

function historicoSofiaContem(estado, trechos, limite = 12) {
  const lista = Array.isArray(trechos) ? trechos : [trechos];
  return [...estado.mensagens]
    .reverse()
    .filter(m => m.role === 'assistant' && typeof m.content === 'string')
    .slice(0, limite)
    .some(m => lista.some(trecho => m.content.includes(trecho)));
}

async function enviarRodapeTransferencia(conversationId, estado) {
  if (historicoSofiaContem(estado, 'Enquanto fazemos o seu direcionamento', 4)) return;
  await sleep(INTERVALO_MENSAGENS_MS);
  await sendMessage(conversationId, RODAPE_TRANSFERENCIA);
  estado.mensagens.push({ role: 'assistant', content: RODAPE_TRANSFERENCIA });
  log({ tipo: 'rodape_transferencia', conversationId });
}

app.get('/health', (_req, res) => res.json({ ok: true }));

app.post('/webhook/chatwoot', async (req, res) => {
  res.status(200).json({ received: true });

  try {
    const body = req.body || {};

    if (body.event === 'conversation_status_changed' && body.status === 'resolved') {
      const convId = body.id || body.conversation?.id;
      if (convId) {
        conversa.reset(String(convId));
        log({ tipo: 'reset', conversationId: convId, motivo: 'conversa_resolvida' });
      }
      return;
    }

    if (body.event !== 'message_created') return;
    if (body.private) return;
    if (INBOX_ID && body.inbox?.id !== INBOX_ID) return;

    if (body.message_type === 'outgoing') {
      const senderId = body.sender?.id;
      const senderType = body.sender?.type;
      const convId = body.conversation?.id;
      if (convId && senderType === 'user' && senderId !== SOFIA_USER_ID) {
        const key = String(convId);
        const estado = conversa.get(key);
        estado.pausado = true;
        estado.aguardandoAtendente = false;
        estado.contadorAvisoEspera = 0;
        conversa.set(key, estado);
        log({ tipo: 'pausado_por_humano', conversationId: convId, senderId });
      }
      return;
    }

    if (body.message_type !== 'incoming') return;

    const sourceId = body.conversation?.meta?.sender?.identifier || '';
    if (sourceId.endsWith('@g.us')) return;

    const conversationId = body.conversation?.id;
    if (!conversationId) return;

    const phoneNumber = (body.sender?.phone_number || '').replace(/\D/g, '');
    let texto = body.content || '';

    if (!texto && body.attachments?.length) {
      const audio = body.attachments.find(a => a.file_type === 'audio');
      if (audio?.data_url) {
        try {
          const base64 = await downloadAttachment(audio.data_url);
          const transcrito = await transcreverBase64(base64, 'ogg');
          if (transcrito) {
            texto = `[audio transcrito]: ${transcrito}`;
            log({ tipo: 'audio_in', conversationId, transcrito });
          } else {
            await sendMessage(conversationId, 'Nao consegui entender o audio, pode escrever?');
            return;
          }
        } catch (err) {
          log({ tipo: 'erro', etapa: 'audio', conversationId, erro: err.message });
          await sendMessage(conversationId, 'Tive um problema com o audio, pode escrever?');
          return;
        }
      }
    }

    if (!texto) {
      log({ tipo: 'ignorado', motivo: 'sem_texto', conversationId });
      return;
    }

    const convKey = String(conversationId);

    await conversa.withLock(convKey, async () => {
      const estado = conversa.get(convKey);

      if (estado.pausado) {
        // Aguardando atendente humano pegar a conversa apos transferencia
        if (estado.aguardandoAtendente && (estado.contadorAvisoEspera || 0) < MAX_AVISOS_ESPERA) {
          await sendMessage(conversationId, msgAguardando(estado.equipePendente));
          estado.contadorAvisoEspera = (estado.contadorAvisoEspera || 0) + 1;
          conversa.set(convKey, estado);
          log({ tipo: 'aviso_espera', conversationId, contador: estado.contadorAvisoEspera });
          return;
        }
        log({ tipo: 'ignorado', motivo: 'pausado', conversationId });
        return;
      }

      // Atalho deterministico: HUMANO_MENU_RESPOSTA — cliente respondeu ao menu de roteamento.
      // Gating: ultima msg da Sofia precisa ser o HUMANO_MENU_PERGUNTA.
      // Mapeia 1/2/3 (ou variantes textuais) pra equipe certa e transfere direto.
      {
        const ultimaSofiaMenu = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiMenu = ultimaSofiaMenu && typeof ultimaSofiaMenu.content === 'string'
          && ultimaSofiaMenu.content.includes('Pra eu te conectar com a pessoa certa');
        if (ultimaFoiMenu) {
          let equipe = null;
          let msgConf = '';
          if (/\b(1|um)\b|agendar|agendamentos?|marcar|remarcar|cancelar|desmarcar/i.test(texto)) {
            // TODO: trocar pra 'Sandro' (ou time dele) quando ele tiver login no Chatwoot.
            equipe = 'Recepção';
            msgConf = 'Perfeito! Vou te direcionar pra equipe que cuida dos agendamentos, em breve alguém fala com você. 💙';
          } else if (/\b(2|dois|aba|nexus|autismo|tea|mara)\b/i.test(texto)) {
            equipe = 'Mara Nexus';
            msgConf = 'Vou te direcionar pra Mara, em breve ela fala com você. 💙';
          } else if (/\b(3|tres|três|pilates|pilatis|pilatys)\b/i.test(texto) || temPalavraSimilar(texto, 'pilates')) {
            equipe = 'Recepção';
            msgConf = 'Vou te direcionar pra recepção, em breve alguém fala com você. 💙';
          }
          if (equipe) {
            await sendMessage(conversationId, msgConf);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: msgConf });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = equipe;
            conversa.set(convKey, estado);
            await enviarRodapeTransferencia(conversationId, estado);
            await assignTeam(conversationId, equipe);
            log({ tipo: 'humano_menu_resposta', conversationId, texto, equipe });
            return;
          }
          // Se cliente escreveu outro assunto (ex: "hidro", "plano", "tô com dor"),
          // deixa cair no fluxo normal (LLM/atalhos) — nao retorna.
        }
      }

      // Atalho deterministico: AVALIACAO NEUROPSICOLOGICA — cliente pediu atendente antes de escolher Particular/Plano.
      // Como cada caminho vai para uma equipe diferente, nao transfere ainda.
      if (ehMensagemHumano(texto)) {
        const ultimaSofiaNeuro = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiPerguntaNeuro = ultimaSofiaNeuro && typeof ultimaSofiaNeuro.content === 'string'
                                      && ultimaSofiaNeuro.content.includes('Para darmos início a essa avaliação por aqui');
        if (ultimaFoiPerguntaNeuro) {
          const NEURO_ESCOLHA_DESTINO = `Claro, eu te direciono sim. 💙

Só para eu encaminhar para a pessoa certa: o atendimento da Avaliação Neuropsicológica será no formato Particular ou por Plano de Saúde?`;
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: NEURO_ESCOLHA_DESTINO });
          conversa.set(convKey, estado);
          await sendMessage(conversationId, NEURO_ESCOLHA_DESTINO);
          log({ tipo: 'neuro_humano_pede_modalidade', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: TERAPIA ABA — cliente pediu atendente antes de escolher caminho.
      // Como plano/particular/reembolso/clinico possuem destinos diferentes, primeiro confirma o caminho.
      if (ehMensagemHumano(texto)) {
        const ultimaSofiaABA = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiPerguntaABA = ultimaSofiaABA && typeof ultimaSofiaABA.content === 'string'
          && (
            ultimaSofiaABA.content.includes('o atendimento seria por plano de saúde/convênio ou no formato particular')
            || ultimaSofiaABA.content.includes('Seu plano está nessa lista?')
            || ultimaSofiaABA.content.includes('Terapia ABA ou atendimento clínico relacionado ao autismo')
          );
        if (ultimaFoiPerguntaABA) {
          const ABA_ESCOLHA_DESTINO = `Claro, eu te direciono sim. 💙

Só para eu encaminhar para a pessoa certa: o atendimento de Terapia ABA será por plano de saúde/convênio ou no formato particular?`;
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: ABA_ESCOLHA_DESTINO });
          conversa.set(convKey, estado);
          await sendMessage(conversationId, ABA_ESCOLHA_DESTINO);
          log({ tipo: 'aba_humano_pede_modalidade', conversationId, texto });
          return;
        }
      }

      if (ehMensagemHumano(texto) && !ehTextoTerapiaABA(texto)) {
        const e = conversa.get(convKey);
        const txtConv = (e.mensagens || []).map(m => typeof m.content === 'string' ? m.content : '').join(' ').toLowerCase();

        // Detecta contextos pra rotear sem precisar do menu.
        const contextoNeuro = /avaliação neuropsicológica|avaliacao neuropsicologica|neuropsicológica|neuropsicologica|neuropsi/i.test(txtConv);
        const contextoABA = !contextoNeuro && (
          contextoSofiaABA(e)
          || /\b(terapia\s*aba|aba\s*nexus|acqua\s*aba|plano\s*integrativo\s*aba|autismo\s*.*\baba\b)\b/i.test(txtConv)
        );
        const contextoPilates = /aqui no pilates trabalhamos/i.test(txtConv);
        const ehExistente = /\b(já sou cliente|sou cliente|ja sou cliente|já vim|ja vim|já faço|ja faco)\b/.test(txtConv);
        const contextoServico = /aqui no pilates trabalhamos|a nossa hidroginástica|a hidroterapia é um tratamento|trabalhamos com duas atividades diferentes|diferente de uma academia convencional/i.test(txtConv);
        const jaPerguntouMenu = (e.mensagens || []).some(m =>
          m.role === 'assistant' && typeof m.content === 'string' && m.content.includes('Pra eu te conectar com a pessoa certa'));

        // Sem contexto e sem menu mostrado ainda: pergunta o assunto antes de transferir.
        if (!contextoABA && !ehExistente && !contextoServico && !jaPerguntouMenu) {
          const HUMANO_MENU_PERGUNTA = `Claro! 💙 Pra eu te conectar com a pessoa certa, me conta rapidinho qual o assunto:

1️⃣ Agendamento (marcar / remarcar / cancelar)
2️⃣ Terapia ABA / Autismo / TEA
3️⃣ Pilates

Se for outro assunto, pode escrever também!`;
          e.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          e.mensagens.push({ role: 'assistant', content: HUMANO_MENU_PERGUNTA });
          conversa.set(convKey, e);
          await sendMessage(conversationId, HUMANO_MENU_PERGUNTA);
          log({ tipo: 'humano_menu_canonico', conversationId, texto });
          return;
        }

        // Tem contexto OU menu ja mostrado: roteia direto.
        let equipeHumano, msgHumano;
        if (contextoABA) {
          equipeHumano = 'Mara Nexus';
          msgHumano = 'Vou te encaminhar para a Mara, em breve ela fala com você. 💙';
        } else if (contextoPilates) {
          equipeHumano = 'Pilates';
          msgHumano = 'Vou te encaminhar para nossa equipe de Pilates, em breve fala com você. 💙';
        } else if (ehExistente) {
          equipeHumano = 'Recepção';
          msgHumano = 'Vou avisar a recepção, em breve alguém fala com você. 💙';
        } else if (jaPerguntouMenu) {
          equipeHumano = 'Recepção';
          msgHumano = 'Sem problemas! Vou te direcionar pra recepção. 💙';
        } else {
          equipeHumano = 'Tayna';
          msgHumano = 'Vou te encaminhar para a Tayna, em breve ela fala com você. 💙';
        }
        e.pausado = true;
        e.aguardandoAtendente = true;
        e.contadorAvisoEspera = 0;
        e.equipePendente = equipeHumano;
        await sendMessage(conversationId, msgHumano);
        e.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
        e.mensagens.push({ role: 'assistant', content: msgHumano });
        await enviarRodapeTransferencia(conversationId, e);
        conversa.set(convKey, e);
        await assignTeam(conversationId, equipeHumano);
        log({ tipo: 'handoff', conversationId, texto, equipe: equipeHumano });
        return;
      }

      if (estado.mensagens.length === 0) {
        // Conversa nova: desatribui qualquer time herdado de transferencia anterior
        unassignTeam(conversationId).catch(err => log({ tipo: 'unassign_erro', conversationId, erro: err.message }));
      }

      if (estado.mensagens.length === 0 && phoneNumber) {
        const nome = body.sender?.name || '';
        registrarNovoLead(nome, phoneNumber)
          .then(r => r && log({ tipo: 'crm_lead', conversationId, pessoaId: r.pessoa?.id, oportunidadeId: r.oportunidade?.id }))
          .catch(err => log({ tipo: 'crm_erro', conversationId, erro: err.message }));
      }

      estado.ultimaMsgCliente = Date.now();
      estado.avisoEnviado = false;

      // Atalho deterministico: saudacao inicial canonica.
      // Garante que toda conversa nova com mensagem de saudacao simples receba
      // o texto exato com a pergunta "novo ou existente?" — load-bearing pro roteamento.
      // gpt-4o-mini parafraseia o texto canonico mesmo com instrucao explicita no prompt.
      if (estado.mensagens.length === 0 && /^[\s.!?,]*(o+i+e*|oai+|ol[aá]+|oal[aá]?|al[oô]+|hey+|h[ie]llo+|hi+|bom\s*dia|boa\s*(tarde|noite)|e\s*a[íi]+|ea[íi]+|salve|opa)[\s.!?,😊💙🙂🤗👋]*$/i.test(texto.trim())) {
        const horaBR = parseInt(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }), 10);
        const periodo = horaBR < 12 ? 'bom dia' : horaBR < 18 ? 'boa tarde' : 'boa noite';
        const SAUDACAO_INICIAL = `Olá, ${periodo} 💙 Eu sou a Sofia, recepcionista virtual da Clínica Acqua Desenvolver. É um prazer receber seu contato! Estou aqui pra ouvir sua necessidade e encaminhar seu atendimento da melhor forma — seja sobre serviços, planos atendidos ou agendamento. Como posso te ajudar?`;
        await sendMessage(conversationId, SAUDACAO_INICIAL);
        estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
        estado.mensagens.push({ role: 'assistant', content: SAUDACAO_INICIAL });
        conversa.set(convKey, estado);
        log({ tipo: 'saudacao_canonica', conversationId, texto });
        return;
      }

      // Atalho deterministico: CLIENTE EXISTENTE — cliente respondeu "ja sou cliente" apos a pergunta novo/cliente.
      // Gating: ultima msg da Sofia perguntou novo/cliente + cliente confirma "ja cliente" sem dizer "novo".
      // Acao: msg curta + transfere DIRETO pra Recepcao (handoff secao 5: cliente existente -> Recepcao).
      // Mitiga bug do gpt-4o-mini de "narrar transferencia sem chamar tool" pra fluxo de cliente existente.
      const TEXTO_DIZ_JA_CLIENTE = /\b(j[áa]\s*sou|sou\s*cliente|sou\s*paciente|cliente\s*(daqui|da\s*cl[íi]nica|sim|aqui)|j[áa]\s*conhe[çc]o|j[áa]\s*frequent[oae]|j[áa]\s*venho|j[áa]\s*atend[oei])/i.test(texto);
      const TEXTO_DIZ_NOVO = /\b(novo|nova|primeira\s*vez|nunca|ainda\s*n[ãa]o|n[ãa]o\s*sou)\b/i.test(texto);
      if (TEXTO_DIZ_JA_CLIENTE && !TEXTO_DIZ_NOVO) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaPerguntouNovoCliente = ultimaSofia
          && typeof ultimaSofia.content === 'string'
          && /\bnovo/i.test(ultimaSofia.content)
          && /\b(cliente|paciente|conhece)/i.test(ultimaSofia.content);
        if (ultimaPerguntouNovoCliente) {
          const CLIENTE_EXISTENTE_TXT = 'Que bom te ver por aqui de novo! 💙 Um instante, já estou te direcionando para nossa equipe da recepção…';
          await sendMessage(conversationId, CLIENTE_EXISTENTE_TXT);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: CLIENTE_EXISTENTE_TXT });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'cliente_existente_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: OUVIDORIA — cliente menciona reclamacao/elogio/sugestao/ouvidoria.
      // Manda email da Ouvidoria. Roda antes do menu de cliente existente pra capturar a intencao
      // mesmo se o cliente disser "sou cliente e quero fazer uma reclamacao" — o atalho de cliente
      // existente nao dispara porque ja teve return aqui.
      // Nao transfere — pode ser que o cliente so queira o email mesmo.
      if (/\b(ouvidoria|reclama[çc][aã]o|reclamar|reclama[çc][õo]es|elogi[oa]r?|elogios?|sugest[aã]o|sugest[õo]es|sugerir|den[uú]nci[ao]s?|denunciar)\b/i.test(texto)
          || temPalavraSimilar(texto, 'ouvidoria') || temPalavraSimilar(texto, 'reclamacao')) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('ouvidoria.acquadesenvolver@gmail.com');
        if (!jaMandou) {
          const OUVIDORIA_TEXTO = `Sua opinião é muito importante para nós! 💙

Caso deseje enviar uma sugestão, elogio ou reclamação, temos um canal exclusivo de Ouvidoria que é direcionado diretamente à nossa Diretoria:

📧 ouvidoria.acquadesenvolver@gmail.com

Posso te ajudar com mais alguma coisa?`;
          await sendMessage(conversationId, OUVIDORIA_TEXTO);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: OUVIDORIA_TEXTO });
          conversa.set(convKey, estado);
          log({ tipo: 'ouvidoria_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: CLIENTE_EXISTENTE_MENU — cliente diz que ja eh cliente.
      // Dispara em qualquer momento (primeira msg ou apos a apresentacao da Sofia).
      // Mostra menu de 5 opcoes (Desmarcar/Administrativo/Financeiro/Coordenacao/Outros).
      // Substitui o roteamento antigo (que ia direto pra Recepcao) pra dar mais autonomia ao cliente.
      const CLIENTE_EXISTENTE_MENU = `Que bom ter você por aqui novamente! 💙 Para que eu possa te direcionar ao setor correto, por favor, selecione uma das opções abaixo:

1️⃣ Desmarcar ou remarcar um atendimento
2️⃣ Falar com o Administrativo
3️⃣ Falar com o Financeiro
4️⃣ Falar com a Coordenação Clínica
5️⃣ Outros assuntos

Lembrando que a sua opinião é muito importante para nós! Caso deseje enviar uma sugestão, elogio ou reclamação, temos um canal exclusivo de Ouvidoria que é direcionado diretamente à nossa Diretoria:
📧 ouvidoria.acquadesenvolver@gmail.com`;
      if (/\b(j[aá]\s*sou\s*cliente|sou\s*cliente|j[aá]\s*sou\s*paciente|sou\s*paciente|j[aá]\s*sou\s*alun[oa]|sou\s*alun[oa]|j[aá]\s*fa[çc]o\s*(tratamento|terapia|atendimento|sess[aã]o|aula)|j[aá]\s*frequento|j[aá]\s*venho)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Para que eu possa te direcionar ao setor correto');
        if (!jaMandou) {
          await sendMessage(conversationId, CLIENTE_EXISTENTE_MENU);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: CLIENTE_EXISTENTE_MENU });
          conversa.set(convKey, estado);
          log({ tipo: 'cliente_existente_menu_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: CLIENTE_EXISTENTE_OPCAO — cliente respondeu ao menu (1-5).
      // Gating: ultima msg da Sofia precisa ser o CLIENTE_EXISTENTE_MENU.
      // Aceita numero (1, "um", "primeira") OR nome (administrativo, financeiro, etc) com fuzzy.
      // Roteamento:
      //   1 (Desmarcar) -> Recepcao
      //   2 (Administrativo) -> Tayna
      //   3 (Financeiro) -> Mara Nexus
      //   4 (Coordenacao Clinica) -> Recepcao + nota privada pra identificar o coordenador correto
      //   5 (Outros) -> Recepcao
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiMenuCliente = ultimaSofia && typeof ultimaSofia.content === 'string'
                                      && ultimaSofia.content.includes('Para que eu possa te direcionar ao setor correto');
        if (ultimaFoiMenuCliente) {
          let opcao = null, equipe = null, msgTransfer = null, notaPrivada = null;
          if (/\b(1|um|uma|primeira|desmarcar?|desmarca[çc][aã]o|cancelar|cancela|remarcar?|remarca[çc][aã]o)\b/i.test(texto)
              || temPalavraSimilar(texto, 'desmarcar')) {
            opcao = 1; equipe = 'Recepção';
            msgTransfer = 'Perfeito! Vou te direcionar agora para a nossa Recepção pra cuidar do desmarque. Um momento, por favor... 💙';
          } else if (/\b(2|dois|duas|segunda|administrativ[oa]s?|admin)\b/i.test(texto)
                     || temPalavraSimilar(texto, 'administrativo')) {
            opcao = 2; equipe = 'Tayna';
            msgTransfer = 'Perfeito! Vou te encaminhar para o nosso Administrativo agora mesmo. Um momento, por favor... 💙';
          } else if (/\b(3|tr[êe]s|terceira|financeir[oa]s?|finance)\b/i.test(texto)
                     || temPalavraSimilar(texto, 'financeiro')) {
            opcao = 3; equipe = 'Mara Nexus';
            msgTransfer = 'Perfeito! Vou te encaminhar para o nosso Financeiro agora mesmo. Um momento, por favor... 💙';
          } else if (/\b(4|quatro|quarta|coordena[çc][aã]o|coordenador[a]?|cl[ií]nica)\b/i.test(texto)
                     || temPalavraSimilar(texto, 'coordenacao') || temPalavraSimilar(texto, 'coordenadora')) {
            opcao = 4; equipe = 'Recepção';
            msgTransfer = 'Perfeito! Vou te direcionar para que a Coordenação Clínica fale com você. Um momento, por favor... 💙';
            notaPrivada = '⚠️ Cliente solicitou Coordenação Clínica. Identificar qual coordenação deve assumir e encaminhar manualmente.';
          } else if (/\b(5|cinco|quinta|outros?\s*assuntos?|outr[oa]s?)\b/i.test(texto)) {
            opcao = 5; equipe = 'Recepção';
            msgTransfer = 'Sem problemas! Vou te direcionar pra nossa Recepção, que vai te ajudar com seu assunto. Um momento, por favor... 💙';
          }
          if (opcao !== null) {
            await sendMessage(conversationId, msgTransfer);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: msgTransfer });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = equipe;
            conversa.set(convKey, estado);
            if (notaPrivada) {
              try { await postPrivateNote(conversationId, notaPrivada); }
              catch (err) { log({ tipo: 'nota_erro', conversationId, erro: err.message }); }
            }
            await enviarRodapeTransferencia(conversationId, estado);
            await assignTeam(conversationId, equipe);
            log({ tipo: 'cliente_existente_opcao_canonico', conversationId, texto, opcao, equipe });
            return;
          }
        }
      }

      // Atalho deterministico: cliente pediu LISTA GERAL de planos.
      // Detecta variacoes tipo "quais planos atendem", "que convenios", "lista de planos", etc.
      if (estado.mensagens.length <= 2
          && (/\b(quais|que|todos|lista de|me (fala|passa|diga|conta) (sobre )?(os )?)[\s\w]{0,30}(planos|conv[êe]nios)\b/i.test(texto)
              || /\b(planos|conv[êe]nios)[\s\w]{0,30}(atendem|aceitam|tem|trabalham|cobrem|que voc[êe]s)\b/i.test(texto))
          && !ehAvaliacaoNeuropsicologica(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Atendemos pelos seguintes planos');
        if (!jaMandou) {
          const lista = planosListaGeral();
          await sendMessage(conversationId, lista);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: lista });
          conversa.set(convKey, estado);
          log({ tipo: 'planos_lista_geral', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: AVALIACAO NEUROPSICOLOGICA — cliente respondeu Particular/Plano.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiNeuro = ultimaSofia && typeof ultimaSofia.content === 'string'
                               && ultimaSofia.content.includes('Para darmos início a essa avaliação por aqui');
        if (ultimaFoiNeuro) {
          const querPlano = querPlanoNeuro(texto);
          const querParticular = querParticularNeuro(texto);

          if (querParticular) {
            const NEURO_PARTICULAR_1 = `Perfeito! Como o atendimento será no formato particular, lembramos que aceitamos tanto o pedido médico quanto o encaminhamento da escola para iniciar o processo.

Estou transferindo a sua conversa agora mesmo para a nossa equipe, onde você poderá sanar todas as suas dúvidas sobre a avaliação, valores do procedimento completo e verificar os dias e horários disponíveis na nossa agenda.`;
            const NEURO_PARTICULAR_2 = `Aproveite para nos acompanhar no Instagram @acquadesenvolver

Nota: Nosso canal oficial de Ouvidoria está sempre disponível em ouvidoria.acquadesenvolver@gmail.com`;
            await sendMessage(conversationId, NEURO_PARTICULAR_1);
            log({ tipo: 'neuro_particular_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, NEURO_PARTICULAR_2);
            log({ tipo: 'neuro_particular_parte_enviada', conversationId, parte: 2 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: NEURO_PARTICULAR_1 });
            estado.mensagens.push({ role: 'assistant', content: NEURO_PARTICULAR_2 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Mara Nexus';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu Avaliação Neuropsicológica no formato particular. Encaminhar para Mara para dúvidas, valores do procedimento completo e agenda.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Mara Nexus');
            log({ tipo: 'neuro_particular_canonico', conversationId, texto });
            return;
          }

          if (querPlano) {
            const NEURO_PLANO = `Perfeito! Para Avaliação Neuropsicológica por Plano de Saúde, precisamos verificar se o seu convênio possui cobertura para esse procedimento.

Também é obrigatório ter o pedido médico em mãos para a liberação das sessões pelo convênio.

Vou direcionar sua conversa para a nossa recepção, que vai conferir o seu plano, validar a documentação e te orientar sobre a disponibilidade de agenda. Um momento, por favor... 💙`;
            await sendMessage(conversationId, NEURO_PLANO);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: NEURO_PLANO });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu Avaliação Neuropsicológica por plano de saúde. Recepção deve verificar cobertura, pedido médico, documentação e agenda.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await enviarRodapeTransferencia(conversationId, estado);
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'neuro_plano_canonico', conversationId, texto });
            return;
          }
        }
      }

      // Atalho deterministico: FISIOTERAPIA — cliente respondeu ao menu Particular/Plano.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiFisioterapia = ultimaSofia && typeof ultimaSofia.content === 'string'
                                      && ultimaSofia.content.includes('nosso serviço de fisioterapia')
                                      && ultimaSofia.content.includes('formato Particular ou através de algum Plano de Saúde');
        if (ultimaFoiFisioterapia) {
          const querPlano = /\b(plano(s)?|conv[êe]nio(s)?|convenio(s)?|arcelor|funssest|bluzz|petrobras|unimed|unided|seguro(s)?|carteirinha)\b/i.test(texto)
                            || temPalavraSimilar(texto, 'convenio', 2);
          const querParticular = /\b(particular(es)?|privado|sem\s*plano|valor(es)?|pre[çc]o(s)?|quanto|custa|or[çc]amento|pacote(s)?)\b/i.test(texto);

          if (querPlano) {
            const FISIOTERAPIA_PLANO_1 = `Para o setor de Fisioterapia, nós realizamos atendimentos através dos seguintes planos de saúde:

-ArcelorMittal
-Bluzz Saúde
-Funssest
-Petrobras

📄 Para darmos andamento ao seu agendamento pelo plano, vou te orientar a respeito dos documentos necessários e em seguida você será direcionado ao atendimento da nossa equipe de recepção.

Tenha em mãos:
-Foto do seu documento oficial com foto;
-Foto da sua carteirinha do plano de saúde;
-Foto do seu encaminhamento médico (o pedido médico é obrigatório para a liberação das sessões pelo convênio).

A nossa equipe já vai pegar os seus dados, validar as informações junto ao seu plano de saúde e te auxiliar na escolha do melhor dia e horário para o seu tratamento!`;
            const FISIOTERAPIA_PLANO_2 = `Enquanto nossa recepção assume o atendimento, venha nos acompanhar de perto no Instagram @acquadesenvolver

Nota: Lembre-se que o nosso canal oficial de Ouvidoria está sempre disponível em ouvidoria.acquadesenvolver@gmail.com`;
            await sendMessage(conversationId, FISIOTERAPIA_PLANO_1);
            log({ tipo: 'fisioterapia_plano_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, FISIOTERAPIA_PLANO_2);
            log({ tipo: 'fisioterapia_plano_parte_enviada', conversationId, parte: 2 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: FISIOTERAPIA_PLANO_1 });
            estado.mensagens.push({ role: 'assistant', content: FISIOTERAPIA_PLANO_2 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu Fisioterapia por plano. Recepção deve validar documento, carteirinha, encaminhamento médico obrigatório e cobertura.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'fisioterapia_plano_canonico', conversationId, texto });
            return;
          }

          if (querParticular) {
            const FISIOTERAPIA_PARTICULAR_1 = `Perfeito! O nosso atendimento particular garante a você uma avaliação detalhada e um plano de tratamento totalmente focado na sua reabilitação.

📄 Uma dica importante: Para o formato particular você não precisa obrigatoriamente de um pedido médico para começar. Mas, caso você já tenha um encaminhamento, laudo médico ou exames de imagem recentes (como raio-x ou ressonância), por favor, já deixe esses documentos separados ou envie a foto deles aqui para nós! Assim, eu já disponibilizo tudo direto para a nossa equipe de fisioterapia antes mesmo da sua chegada.

Por favor, aguarde só um instante enquanto eu te direciono para a nossa recepção concluir o seu agendamento e encontrar o melhor horário para você.`;
            const FISIOTERAPIA_PARTICULAR_2 = `Enquanto nossa equipe assume o atendimento, aproveite para nos acompanhar no Instagram @acquadesenvolver para conferir dicas de movimento e saúde!

Nota: Nosso canal oficial de Ouvidoria está sempre à disposição em ouvidoria.acquadesenvolver@gmail.com`;
            await sendMessage(conversationId, FISIOTERAPIA_PARTICULAR_1);
            log({ tipo: 'fisioterapia_particular_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, FISIOTERAPIA_PARTICULAR_2);
            log({ tipo: 'fisioterapia_particular_parte_enviada', conversationId, parte: 2 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: FISIOTERAPIA_PARTICULAR_1 });
            estado.mensagens.push({ role: 'assistant', content: FISIOTERAPIA_PARTICULAR_2 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu Fisioterapia particular. Recepção deve concluir agendamento, alinhar melhor horário e anexar encaminhamento/laudos/exames se enviados.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'fisioterapia_particular_canonico', conversationId, texto });
            return;
          }
        }
      }

      // Atalho deterministico: TERAPIA CLINICA — cliente respondeu ao menu Particular/Plano.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiTerapiaClinica = ultimaSofia && typeof ultimaSofia.content === 'string'
                                       && ultimaSofia.content.includes('o seu atendimento clínico será por plano de saúde ou no formato particular');
        if (ultimaFoiTerapiaClinica) {
          const querPlano = /\b(plano(s)?|conv[êe]nio(s)?|convenio(s)?|arcelor|funssest|bluzz|petrobras|meridional|unimed|unided|seguro(s)?|gvix|carteirinha)\b/i.test(texto)
                            || temPalavraSimilar(texto, 'convenio', 2)
                            || temPalavraSimilar(texto, 'unimed', 2);
          const querParticular = /\b(particular(es)?|privado|sem\s*plano|valor(es)?|pre[çc]o(s)?|quanto|custa|or[çc]amento|pacote(s)?)\b/i.test(texto);

          if (querPlano) {
            const TERAPIA_CLINICA_PLANO_1 = `Para o atendimento clínico por plano de saúde, nós aceitamos os seguintes convênios:

-*ArcelorMittal*
-*Bluzz Saúde*
-*Funssest*
-*Petrobras*
-*Meridional Saúde*
-*Unimed (via Gvix)*: Atendemos exclusivamente as especialidades de Psicologia e Terapia Ocupacional (com grade de horários reduzida, configurada direto na plataforma da Gvix).
-*Unimed Seguros*

Visto que cada convênio possui suas próprias particularidades e regras de liberação, já estou transferindo a sua conversa agora mesmo para a nossa equipe de recepção.`;
            const TERAPIA_CLINICA_PLANO_2 = `📄 *Para adiantar o seu atendimento, por favor tenha em mãos:*
-Seu documento oficial com foto;
-Sua carteirinha do convênio;
-Seu encaminhamento médico (obrigatório para liberação de alguns convênios).`;
            const TERAPIA_CLINICA_PLANO_3 = `⏰ *Lembrete importante*: No dia da sua consulta, pedimos a gentileza de chegar com 10 a 15 minutos de antecedência para realizarmos os procedimentos burocráticos obrigatórios do convênio.

Aguarde só um instante que estou te encaminhando para recepção!`;
            await sendMessage(conversationId, TERAPIA_CLINICA_PLANO_1);
            log({ tipo: 'terapia_clinica_plano_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, TERAPIA_CLINICA_PLANO_2);
            log({ tipo: 'terapia_clinica_plano_parte_enviada', conversationId, parte: 2 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, TERAPIA_CLINICA_PLANO_3);
            log({ tipo: 'terapia_clinica_plano_parte_enviada', conversationId, parte: 3 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: TERAPIA_CLINICA_PLANO_1 });
            estado.mensagens.push({ role: 'assistant', content: TERAPIA_CLINICA_PLANO_2 });
            estado.mensagens.push({ role: 'assistant', content: TERAPIA_CLINICA_PLANO_3 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu atendimento clínico por plano de saúde. Recepção deve validar convênio, documento, carteirinha, encaminhamento médico quando obrigatório e regras de liberação.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'terapia_clinica_plano_canonico', conversationId, texto });
            return;
          }

          if (querParticular) {
            const TERAPIA_CLINICA_PARTICULAR_1 = `No formato particular, você não precisa de encaminhamento médico para iniciar o atendimento clínico.

No entanto, se você já tiver algum laudo, relatório escolar ou pedido anterior, pode enviar a foto por aqui. Assim, já disponibilizo os documentos para a equipe analisar o seu caso.`;
            const TERAPIA_CLINICA_PARTICULAR_2 = `Estou te transferindo agora mesmo para a nossa equipe de recepção passar os valores e agendar o seu horário!

Enquanto a recepção assume o atendimento, aproveite para nos acompanhar no Instagram @acquadesenvolver`;
            await sendMessage(conversationId, TERAPIA_CLINICA_PARTICULAR_1);
            log({ tipo: 'terapia_clinica_particular_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, TERAPIA_CLINICA_PARTICULAR_2);
            log({ tipo: 'terapia_clinica_particular_parte_enviada', conversationId, parte: 2 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: TERAPIA_CLINICA_PARTICULAR_1 });
            estado.mensagens.push({ role: 'assistant', content: TERAPIA_CLINICA_PARTICULAR_2 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu atendimento clínico particular. Recepção deve passar valores, agendar horário e anexar laudo/relatório/pedido anterior se enviados.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'terapia_clinica_particular_canonico', conversationId, texto });
            return;
          }
        }
      }

      // Atalho deterministico: NUTRICAO — cliente respondeu ao menu Particular/Plano/Valores.
      // Fica antes de Unimed para que "Unimed" dentro do fluxo de Nutricao caia na opcao Plano,
      // nao no fluxo geral de Unimed.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiNutricao = ultimaSofia && typeof ultimaSofia.content === 'string'
                                  && ultimaSofia.content.includes('você deseja realizar o seu atendimento no formato Particular');
        if (ultimaFoiNutricao) {
          const querValores = /\b(valor(es)?|pre[çc]o(s)?|quanto|custa|or[çc]amento|planos?\s*de\s*acompanhamento|pacote(s)?)\b/i.test(texto);
          const querPlano = /\b(plano(s)?|conv[êe]nio(s)?|unimed|unided|arcelor|funssest|bluzz|petrobras|seguro(s)?)\b/i.test(texto)
                            || temPalavraSimilar(texto, 'unimed', 2);
          const querParticular = /\b(particular(es)?|privado|sem\s*plano)\b/i.test(texto);

          if (querValores) {
            const NUTRICAO_VALORES_1 = `Para te passar todos os detalhes sobre os valores das nossas consultas e os nossos planos de acompanhamento nutricional, vou te direcionar agora mesmo para a nossa recepção! Eles conseguem verificar tudo certinho para você.

Mas antes de te passar, já vou deixar aqui duas dicas super importantes para o dia da sua consulta:

👕 Como ir vestido: Venha com roupas leves e confortáveis (como trajes esportivos), pois precisaremos realizar a sua avaliação física e as medições de forma bem precisa.

📊 Preparo para a Bioimpedância: Se a sua consulta incluir o exame de bioimpedância para avaliar a sua composição corporal (massa magra e gordura), é fundamental seguir estas orientações nas 24 horas anteriores:
-Estar em jejum total (inclusive de água) de 4 horas anteriores ao exame;
-Não realizar atividades físicas intensas ou consumir bebidas alcoólicas no dia anterior;
-Evitar tomar café ou bebidas com cafeína no dia da consulta
-Vir com a bexiga vazia (sugerimos urinar antes do exame).`;
            const NUTRICAO_VALORES_2 = `Por favor, aguarde só um instante enquanto a nossa equipe de recepção assume o atendimento por aqui para falar de valores e agendar o seu horário!`;
            await sendMessage(conversationId, NUTRICAO_VALORES_1);
            log({ tipo: 'nutricao_valores_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, NUTRICAO_VALORES_2);
            log({ tipo: 'nutricao_valores_parte_enviada', conversationId, parte: 2 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_VALORES_1 });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_VALORES_2 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu valores de Nutrição. Recepção deve informar valores, planos de acompanhamento e agenda.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'nutricao_valores_canonico', conversationId, texto });
            return;
          }

          if (querPlano) {
            const NUTRICAO_PLANO_1 = `Perfeito! Para o atendimento de Nutrição, nós trabalhamos com uma excelente cobertura de convênios. Atualmente, aceitamos os seguintes planos de saúde por aqui:

-ArcelorMittal
-Funssest
-Bluzz Saúde ⚠️ (Necessita de encaminhamento médico)
-Petrobras
-Unimed (Vitória/Gvix) ⚠️ (Necessita de encaminhamento médico)
-Unimed Seguros ⚠️ (Necessita de encaminhamento médico e segue fluxo de parceria)`;
            const NUTRICAO_PLANO_2 = `💡 Dicas importantes para o dia da sua consulta:

👕 Como ir vestido: Venha com roupas leves e confortáveis (como trajes esportivos), pois precisaremos realizar a sua avaliação física e as medições de forma bem precisa.

📊 Preparo para a Bioimpedância: Se a sua consulta incluir o exame de bioimpedância para avaliar a sua composição corporal (massa magra e gordura), é fundamental seguir estas orientações nas 24 horas anteriores:
-Estar em jejum total (inclusive de água) de 4 horas anteriores ao exame;
-Não realizar atividades físicas intensas ou consumir bebidas alcoólicas no dia anterior;
-Evitar tomar café ou bebidas com cafeína no dia da consulta
-Vir com a bexiga vazia (sugerimos urinar antes do exame).

📄 Não se esqueça de trazer seu documento oficial com foto e o encaminhamento do médico (caso seu plano seja um dos que exigem o documento), além de chegar com 10 a 15 minutos de antecedência.

Para se programar, nossos horários de atendimento são de segunda a sexta, das 7h às 21h, e aos sábados, das 7h às 13h.`;
            const NUTRICAO_PLANO_3 = `Por favor, aguarde só um instante enquanto eu te direciono para a nossa recepção conferir a sua documentação e agendar o melhor horário para você na nossa grade! 💙`;
            await sendMessage(conversationId, NUTRICAO_PLANO_1);
            log({ tipo: 'nutricao_plano_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, NUTRICAO_PLANO_2);
            log({ tipo: 'nutricao_plano_parte_enviada', conversationId, parte: 2 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, NUTRICAO_PLANO_3);
            log({ tipo: 'nutricao_plano_parte_enviada', conversationId, parte: 3 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_PLANO_1 });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_PLANO_2 });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_PLANO_3 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu Nutrição por plano de saúde. Recepção deve conferir documentação, encaminhamento e cobertura.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'nutricao_plano_canonico', conversationId, texto });
            return;
          }

          if (querParticular) {
            const NUTRICAO_PARTICULAR_1 = `Ok entendi! Investir na sua saúde de forma personalizada com o nosso atendimento particular é a sua melhor decisão. 🍏💙

O grande diferencial da nossa clínica é o nosso conceito de cuidado integrado. Aqui, você tem a possibilidade de aliar a sua nutrição a atividades como Pilates, Musculação Terapêutica e Hidroginástica para potencializar ainda mais os seus resultados e cuidar da sua saúde de forma completa!

Para se programar, nossos horários de atendimento são super flexíveis: funcionamos de segunda a sexta, das 7h às 21h, e aos sábados, das 7h às 13h.

Aproveito para deixar duas dicas super importantes para o dia da sua consulta:`;
            const NUTRICAO_PARTICULAR_2 = `👕 Como ir vestido: Venha com roupas leves e confortáveis (como trajes esportivos), pois precisaremos realizar a sua avaliação física e as medições de forma bem precisa.

📊 Preparo para a Bioimpedância: Se a sua consulta incluir o exame de bioimpedância para avaliar a sua composição corporal (massa magra e gordura), é fundamental seguir estas orientações nas 24 horas anteriores:
-Estar em jejum total (inclusive de água) de 4 horas anteriores ao exame;
-Não realizar atividades físicas intensas ou consumir bebidas alcoólicas no dia anterior;
-Evitar tomar café ou bebidas com cafeína no dia da consulta
-Vir com a bexiga vazia (sugerimos urinar antes do exame).`;
            const NUTRICAO_PARTICULAR_3 = `Por favor, aguarde só um instante enquanto eu te direciono para a nossa recepção concluir o seu agendamento e encontrar o melhor horário para você! Só um momento…`;
            await sendMessage(conversationId, NUTRICAO_PARTICULAR_1);
            log({ tipo: 'nutricao_particular_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, NUTRICAO_PARTICULAR_2);
            log({ tipo: 'nutricao_particular_parte_enviada', conversationId, parte: 2 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, NUTRICAO_PARTICULAR_3);
            log({ tipo: 'nutricao_particular_parte_enviada', conversationId, parte: 3 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_PARTICULAR_1 });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_PARTICULAR_2 });
            estado.mensagens.push({ role: 'assistant', content: NUTRICAO_PARTICULAR_3 });
            estado.pausado = true;
            estado.aguardandoAtendente = true;
            estado.contadorAvisoEspera = 0;
            estado.equipePendente = 'Recepção';
            conversa.set(convKey, estado);
            try {
              await postPrivateNote(conversationId, 'Cliente pediu Nutrição particular. Recepção deve concluir agendamento e alinhar melhor horário.');
            } catch (err) {
              log({ tipo: 'nota_erro', conversationId, erro: err.message });
            }
            await assignTeam(conversationId, 'Recepção');
            log({ tipo: 'nutricao_particular_canonico', conversationId, texto });
            return;
          }
        }
      }

      // Atalho deterministico: TERAPIA ABA — fluxo novo com plano, particular/ABA Nexus,
      // reembolso e atendimento clinico relacionado ao autismo.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiInicialABA = ultimaSofia && typeof ultimaSofia.content === 'string'
          && ultimaSofia.content.includes('o atendimento seria por plano de saúde/convênio ou no formato particular');
        const ultimaFoiListaPlanosABA = ultimaSofia && typeof ultimaSofia.content === 'string'
          && ultimaSofia.content.includes('Trabalhamos com alguns convênios parceiros');
        const ultimaFoiPerguntaAbaClinico = ultimaSofia && typeof ultimaSofia.content === 'string'
          && ultimaSofia.content.includes('Terapia ABA ou atendimento clínico relacionado ao autismo');
        const ultimaFoiOpcoesNaoListaABA = ultimaSofia && typeof ultimaSofia.content === 'string'
          && ultimaSofia.content.includes('Gostaria de conhecer mais detalhes sobre o nosso plano Acqua Nexus');

        const contextoABAAtual = contextoSofiaABA(estado);
        const planoAceitoABA = planoABAInformado(texto);
        const textoPlanoNaoAtendidoABA = !planoAceitoABA && planoABANaoAtendido(texto);
        const textoQuerClinicoAutismo = querAtendimentoClinicoAutismo(texto);
        const textoQuerReembolsoABA = querReembolsoABA(texto);
        const textoQuerParticularABA = querParticularABA(texto);
        const textoQuerPlanoABA = querPlanoABA(texto);

        const ABA_INICIAL = `Entendi que você busca informações sobre Terapia ABA. Aqui na Acqua Desenvolver, o cuidado começa com um acolhimento inicial para entendermos a necessidade da família e do aprendiz, garantindo um direcionamento mais individualizado.

Para eu te orientar pelo caminho correto, o atendimento seria por plano de saúde/convênio ou no formato particular?`;

        const ABA_LISTA_PLANOS = `Entendido! 😊 Trabalhamos com alguns convênios parceiros. Atualmente, aceitamos:

* Bluzz Saúde
* Saúde Meridional
* Arcelor Mittal
* Funssest
* Unimed Seguros

Caso o seu plano não esteja na lista, não se preocupe. Temos duas formas de viabilizar o atendimento:

1. Orientações para reembolso: ajudamos você com toda a documentação necessária para solicitar o reembolso junto ao seu plano de saúde.
2. Plano Integrativo ABA Acqua Nexus: nosso plano próprio, desenhado para oferecer um cuidado completo e integrado com condições especiais.

Seu plano está nessa lista?`;

        const ABA_PERGUNTA_ABA_OU_CLINICO = `Perfeito! Para seguir pelo caminho correto, preciso confirmar uma informação importante:

Você está buscando Terapia ABA ou atendimento clínico relacionado ao autismo?`;

        const ABA_NAO_LISTA_OPCOES = `Sem problema. 💙 Nesse caso, temos duas ótimas formas de viabilizar o atendimento:

1. Orientações para reembolso: ajudamos você com toda a documentação necessária para que você solicite o reembolso junto ao seu plano de saúde.
2. Plano Integrativo ABA Acqua Nexus: nosso plano próprio, desenhado para oferecer um cuidado completo e integrado com condições especiais.

Gostaria de conhecer mais detalhes sobre o nosso plano Acqua Nexus ou prefere seguir com as orientações de reembolso?`;

        const enviarTransferenciaABAConvenio = async (origem) => {
          const ABA_CONVENIO_ACOLHIMENTO = `Para seguirmos com o seu agendamento em Terapia ABA, é importante você saber que nosso processo começa com um acolhimento inicial realizado pela nossa Coordenação Clínica.

Esse é o momento de conhecermos sua família e o aprendiz, além de coletarmos os dados fundamentais para traçarmos o melhor caminho terapêutico. É assim que garantimos um vínculo forte e um cuidado totalmente individualizado desde o primeiro dia.`;

          const ABA_CONVENIO_DOCUMENTOS = `Para adiantar o atendimento, por favor, já deixe em mãos ou envie aqui no chat:

* Laudo médico
* Documento de identificação com foto
* Carteirinha do plano de saúde

Caso ainda não tenha o laudo, tudo bem. Orientamos que ele será importante para dar continuidade ao processo, e mesmo assim vou te encaminhar para a Thayna agendar o acolhimento inicial. Só um momento, por favor. 💙`;

          await sendMessage(conversationId, ABA_CONVENIO_ACOLHIMENTO);
          log({ tipo: 'aba_convenio_parte_enviada', conversationId, parte: 1, origem });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, ABA_CONVENIO_DOCUMENTOS);
          log({ tipo: 'aba_convenio_parte_enviada', conversationId, parte: 2, origem });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: ABA_CONVENIO_ACOLHIMENTO });
          estado.mensagens.push({ role: 'assistant', content: ABA_CONVENIO_DOCUMENTOS });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Tayna';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, `Cliente pediu Terapia ABA por convênio${planoAceitoABA ? ` (${planoAceitoABA})` : ''}. Thayna deve agendar acolhimento inicial. Solicitar/validar laudo médico, documento com foto e carteirinha do plano.`);
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Tayna');
          log({ tipo: 'aba_convenio_transfer_canonico', conversationId, texto, origem, plano: planoAceitoABA || null });
        };

        const enviarTransferenciaABAParticular = async (origem) => {
          const ABA_PARTICULAR_1 = `Perfeito! No formato particular, temos o Plano Integrativo ABA Acqua Nexus, nosso plano próprio para oferecer um cuidado completo, integrado e com condições especiais para o acompanhamento terapêutico.

Para seguirmos com o seu agendamento em Terapia ABA, é importante você saber que nosso processo começa com um acolhimento inicial realizado pela nossa Coordenação Clínica.

Esse é o momento de conhecermos sua família e o aprendiz, além de coletarmos os dados fundamentais para traçarmos o melhor caminho terapêutico. É assim que garantimos um vínculo forte e um cuidado totalmente individualizado desde o primeiro dia.`;

          const ABA_PARTICULAR_2 = `Agora, vou te encaminhar para a Mara, que irá verificar a melhor data e horário para esse encontro e te explicar todos os detalhes do Plano Integrativo ABA Acqua Nexus.

Peço apenas que já deixe em mãos, ou envie aqui no chat, o laudo médico e o documento de identificação. Caso ainda não tenha o laudo, a equipe também vai te orientar sobre esse ponto.

Estou te transferindo agora para a nossa equipe humana concluir o seu agendamento. Só um momento! 💙`;

          await sendMessage(conversationId, ABA_PARTICULAR_1);
          log({ tipo: 'aba_particular_parte_enviada', conversationId, parte: 1, origem });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, ABA_PARTICULAR_2);
          log({ tipo: 'aba_particular_parte_enviada', conversationId, parte: 2, origem });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: ABA_PARTICULAR_1 });
          estado.mensagens.push({ role: 'assistant', content: ABA_PARTICULAR_2 });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Mara Nexus';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente pediu Terapia ABA particular / Plano Integrativo ABA Acqua Nexus. Mara deve explicar valores, condições, documentos e agendar acolhimento inicial.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Mara Nexus');
          log({ tipo: 'aba_particular_transfer_canonico', conversationId, texto, origem });
        };

        const enviarTransferenciaABAReembolso = async (origem) => {
          const ABA_REEMBOLSO = `Perfeito! Vou te direcionar para a Mara, que vai te orientar sobre o processo de reembolso, documentação necessária e próximos passos para viabilizar o atendimento.

Só um momento, por favor. 💙`;
          await sendMessage(conversationId, ABA_REEMBOLSO);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: ABA_REEMBOLSO });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Mara Nexus';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente pediu orientação sobre reembolso para Terapia ABA. Mara deve orientar documentação, nota fiscal e próximos passos.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Mara Nexus');
          log({ tipo: 'aba_reembolso_transfer_canonico', conversationId, texto, origem });
        };

        const enviarTransferenciaClinicoAutismo = async (origem) => {
          const ABA_CLINICO_RECEPCAO = `Entendi. Nesse caso, vou te encaminhar para a nossa recepção, que vai verificar a especialidade clínica mais adequada, cobertura do plano, documentação necessária e disponibilidade de horários.

Aguarde só um instante, por favor. 💙`;
          await sendMessage(conversationId, ABA_CLINICO_RECEPCAO);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: ABA_CLINICO_RECEPCAO });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente pediu atendimento clínico relacionado ao autismo. Recepção deve verificar especialidade clínica, cobertura, documentação e agenda.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'aba_clinico_autismo_transfer_canonico', conversationId, texto, origem });
        };

        if (ultimaFoiInicialABA) {
          if (textoQuerClinicoAutismo) {
            await enviarTransferenciaClinicoAutismo('resposta_inicial');
            return;
          }
          if (textoQuerReembolsoABA) {
            await enviarTransferenciaABAReembolso('resposta_inicial');
            return;
          }
          if (textoQuerParticularABA) {
            await enviarTransferenciaABAParticular('resposta_inicial');
            return;
          }
          if (textoQuerPlanoABA || planoAceitoABA || textoPlanoNaoAtendidoABA) {
            const respostaPlanoInicial = textoPlanoNaoAtendidoABA ? ABA_NAO_LISTA_OPCOES : ABA_LISTA_PLANOS;
            await sendMessage(conversationId, respostaPlanoInicial);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: respostaPlanoInicial });
            conversa.set(convKey, estado);
            log({ tipo: textoPlanoNaoAtendidoABA ? 'aba_plano_nao_lista_opcoes' : 'aba_lista_planos_canonico', conversationId, texto });
            return;
          }
        }

        if (ultimaFoiListaPlanosABA) {
          if (textoQuerClinicoAutismo) {
            await enviarTransferenciaClinicoAutismo('lista_planos');
            return;
          }
          if (textoQuerReembolsoABA) {
            await enviarTransferenciaABAReembolso('lista_planos');
            return;
          }
          if (textoQuerParticularABA) {
            await enviarTransferenciaABAParticular('lista_planos');
            return;
          }
          if (planoAceitoABA && ehTextoTerapiaABA(texto)) {
            await enviarTransferenciaABAConvenio('plano_aceito_com_aba');
            return;
          }
          if (planoAceitoABA || ehConfirmacaoUsuario(texto)) {
            await sendMessage(conversationId, ABA_PERGUNTA_ABA_OU_CLINICO);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: ABA_PERGUNTA_ABA_OU_CLINICO });
            conversa.set(convKey, estado);
            log({ tipo: 'aba_pergunta_aba_ou_clinico', conversationId, texto, plano: planoAceitoABA || null });
            return;
          }
          if (textoPlanoNaoAtendidoABA) {
            await sendMessage(conversationId, ABA_NAO_LISTA_OPCOES);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: ABA_NAO_LISTA_OPCOES });
            conversa.set(convKey, estado);
            log({ tipo: 'aba_plano_nao_lista_opcoes', conversationId, texto });
            return;
          }
        }

        if (ultimaFoiPerguntaAbaClinico) {
          if (textoQuerClinicoAutismo) {
            await enviarTransferenciaClinicoAutismo('pergunta_aba_clinico');
            return;
          }
          if (ehTextoTerapiaABA(texto) || /\b(terapia|tratamento|interven[çc][aã]o)\b/i.test(texto)) {
            await enviarTransferenciaABAConvenio('pergunta_aba_clinico');
            return;
          }
          if (ehConfirmacaoUsuario(texto)) {
            await sendMessage(conversationId, ABA_PERGUNTA_ABA_OU_CLINICO);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: ABA_PERGUNTA_ABA_OU_CLINICO });
            conversa.set(convKey, estado);
            log({ tipo: 'aba_confirmacao_ambigua', conversationId, texto });
            return;
          }
        }

        if (ultimaFoiOpcoesNaoListaABA) {
          if (textoQuerReembolsoABA) {
            await enviarTransferenciaABAReembolso('opcoes_nao_lista');
            return;
          }
          if (textoQuerParticularABA || ehTextoTerapiaABA(texto) || ehConfirmacaoUsuario(texto)) {
            await enviarTransferenciaABAParticular('opcoes_nao_lista');
            return;
          }
        }

        if (!contextoABAAtual && ehTextoTerapiaABA(texto) && !ehAvaliacaoNeuropsicologica(texto)) {
          if (textoQuerClinicoAutismo && !/\b(aba|nexus)\b/i.test(texto)) {
            await enviarTransferenciaClinicoAutismo('direto_clinico_autismo');
            return;
          }
          if (textoQuerReembolsoABA) {
            await enviarTransferenciaABAReembolso('direto_reembolso');
            return;
          }
          if (textoQuerParticularABA && /\b(nexus|acqua|particular|valor|valores|pre[çc]o|preco|quanto|custa|or[çc]amento|orcamento)\b/i.test(texto)) {
            await enviarTransferenciaABAParticular('direto_particular');
            return;
          }
          if (textoQuerPlanoABA || planoAceitoABA || textoPlanoNaoAtendidoABA) {
            const respostaPlanoDireto = textoPlanoNaoAtendidoABA ? ABA_NAO_LISTA_OPCOES : ABA_LISTA_PLANOS;
            await sendMessage(conversationId, respostaPlanoDireto);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: respostaPlanoDireto });
            conversa.set(convKey, estado);
            log({ tipo: textoPlanoNaoAtendidoABA ? 'aba_plano_nao_lista_opcoes' : 'aba_lista_planos_canonico', conversationId, texto, direto: true });
            return;
          }

          const mensagemFinal = comApresentacao(estado, 'nossa Terapia ABA', ABA_INICIAL);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'aba_inicial_canonico', conversationId, texto });
          return;
        }
      }

      const TEXTO_UNIMED_SEGUROS = /\bunim[eé]d\s+segur[oa]s?\b|\bsegur[oa]s?\s+unim[eé]d\b|\bunided\s+segur[oa]s?\b|\bunimedi?\s+segur[oa]s?\b/i.test(texto)
                                  || (temPalavraSimilar(texto, 'unimed', 2) && temPalavraSimilar(texto, 'seguros', 2));
      const TEXTO_UNIMED_COMUM = !TEXTO_UNIMED_SEGUROS
                                 && (/\bunim[eé]d\b|\bunided\b|\bunimed[ei]?\b/i.test(texto) || temPalavraSimilar(texto, 'unimed', 2));

      // Atalho deterministico: UNIMED SEGUROS — fluxo proprio, diferente da Unimed comum.
      if (TEXTO_UNIMED_SEGUROS && !ehAvaliacaoNeuropsicologica(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('beneficiários da Unimed Seguros');
        if (!jaMandou) {
          const UNIMED_SEGUROS_INICIAL = `Olá! Sim, nós realizamos atendimentos para beneficiários da Unimed Seguros através de um formato de parceria e prestação de serviços! 🌟

Como esse plano possui um fluxo de liberação específico e personalizado para cada paciente, preciso primeiro entender a sua necessidade.

Me conta: qual é o serviço ou especialidade que você está buscando no momento? (Ex: Terapia clínica, Terapia ABA, Avaliação Neuropsicológica, Fisioterapia, etc.)`;
          await sendMessage(conversationId, UNIMED_SEGUROS_INICIAL);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_SEGUROS_INICIAL });
          conversa.set(convKey, estado);
          log({ tipo: 'unimed_seguros_inicial_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: UNIMED SEGUROS — cliente informou o servico desejado.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiUnimedSeguros = ultimaSofia && typeof ultimaSofia.content === 'string'
                                       && ultimaSofia.content.includes('qual é o serviço ou especialidade que você está buscando');
        if (ultimaFoiUnimedSeguros && ehAvaliacaoNeuropsicologica(texto)) {
          const NEURO_PLANO_UNIMED_SEGUROS = `Perfeito! Para Avaliação Neuropsicológica por Plano de Saúde, precisamos verificar se o seu convênio possui cobertura para esse procedimento.

Também é obrigatório ter o pedido médico em mãos para a liberação das sessões pelo convênio.

Vou direcionar sua conversa para a nossa recepção, que vai conferir o seu plano, validar a documentação e te orientar sobre a disponibilidade de agenda. Um momento, por favor... 💙`;
          await sendMessage(conversationId, NEURO_PLANO_UNIMED_SEGUROS);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: NEURO_PLANO_UNIMED_SEGUROS });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente indicou Avaliação Neuropsicológica dentro do fluxo Unimed Seguros. Recepção deve verificar cobertura, pedido médico, documentação e agenda.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'neuro_plano_canonico', conversationId, texto, origem: 'unimed_seguros' });
          return;
        }
        if (ultimaFoiUnimedSeguros && texto.trim().length >= 3) {
          const UNIMED_SEGUROS_DADOS = `Perfeito! Nós realizamos esse atendimento por aqui e temos cadastro junto à Unimed Seguros.

Para darmos andamento ao seu processo de liberação, existem dois caminhos. Você pode acelerar o processo fazendo o seguinte:
- 📞 Entre em contato com a Central da Unimed Seguros, informe que você já encontrou a nossa clínica para realizar o seu atendimento e passe o nosso CNPJ: 42.516.007/0001-00. Assim eles fazem o contato direto conosco.

- Caso queira falar diretamente conosco, posso te encaminhar para Mara. Neste caso, já tenha em mãos, por favor, os seguintes dados:

- Nome completo do paciente
- Número da carteirinha Unimed Seguros
- Serviço desejado
- Encaminhamento médico

Posso te direcionar para a Mara para dar continuidade?`;
          await sendMessage(conversationId, UNIMED_SEGUROS_DADOS);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_SEGUROS_DADOS });
          conversa.set(convKey, estado);
          log({ tipo: 'unimed_seguros_dados_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: UNIMED SEGUROS — cliente confirmou direcionamento para Mara.
      if (ehConfirmacaoUsuario(texto) || /\b(direcion[a-z]*|encaminh[a-z]*|mara)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiPermissaoMara = ultimaSofia && typeof ultimaSofia.content === 'string'
                                       && ultimaSofia.content.includes('Posso te direcionar para a Mara');
        if (ultimaFoiPermissaoMara) {
          const UNIMED_SEGUROS_TRANSFER = `Perfeito! Vou te direcionar para a Mara agora. Um momento, por favor... 💙`;
          await sendMessage(conversationId, UNIMED_SEGUROS_TRANSFER);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_SEGUROS_TRANSFER });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Mara Nexus';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente pediu atendimento via Unimed Seguros. Validar dados: nome completo, carteirinha, serviço desejado e encaminhamento médico.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Mara Nexus');
          log({ tipo: 'unimed_seguros_transfer_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: UNIMED comum — mensagem canonica com regras contratuais.
      if (TEXTO_UNIMED_COMUM && !ehAvaliacaoNeuropsicologica(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('nossa cobertura para a Unimed atende ao setor clínico');
        if (!jaMandou) {
          const UNIMED_INICIAL = `Olá! Sim, nós realizamos atendimentos pela Unimed, mas com algumas regrinhas contratuais importantes. 🌟

Atualmente, nossa cobertura para a Unimed atende ao setor clínico nas seguintes especialidades:

Psicologia Clínica 🧠

Nutrição 🍎

Terapia Ocupacional Clínica 📋

Se você possui Unimed Seguros, os parâmetros são outros. Escreva *Unimed Seguros* que apresentamos os serviços disponíveis. 💙

Uma informação super importante: nossos atendimentos são feitos exclusivamente via Gvix e funcionam através de uma agenda contratual reduzida. Isso significa que temos uma grade fixa de dias, horários e profissionais específicos que atendem ao plano; nem todos os profissionais da clínica possuem essa agenda liberada.

Sabendo disso, para qual dessas especialidades você gostaria de verificar a disponibilidade de vaga?`;
          await sendMessage(conversationId, UNIMED_INICIAL);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_INICIAL });
          conversa.set(convKey, estado);
          log({ tipo: 'unimed_inicial_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: UNIMED comum — especialidade escolhida ou pedido de agendamento.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiUnimed = ultimaSofia && typeof ultimaSofia.content === 'string'
                                && ultimaSofia.content.includes('para qual dessas especialidades você gostaria de verificar');
        if (ultimaFoiUnimed && ehAvaliacaoNeuropsicologica(texto)) {
          const NEURO_PLANO_UNIMED = `Perfeito! Para Avaliação Neuropsicológica por Plano de Saúde, precisamos verificar se o seu convênio possui cobertura para esse procedimento.

Também é obrigatório ter o pedido médico em mãos para a liberação das sessões pelo convênio.

Vou direcionar sua conversa para a nossa recepção, que vai conferir o seu plano, validar a documentação e te orientar sobre a disponibilidade de agenda. Um momento, por favor... 💙`;
          await sendMessage(conversationId, NEURO_PLANO_UNIMED);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: NEURO_PLANO_UNIMED });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente indicou Avaliação Neuropsicológica dentro do fluxo Unimed comum. Recepção deve verificar cobertura, pedido médico, documentação e agenda.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'neuro_plano_canonico', conversationId, texto, origem: 'unimed_comum' });
          return;
        }
        const escolheuEspecialidadeUnimed =
          /\b(psicologia|psic[oó]log[ao]|nutri[çc][aã]o|nutricionista|terapia\s*ocupacional|ocupacional|\bto\b|agendamento|agendar|marcar|vaga|disponibilidade)\b/i.test(texto);
        if (ultimaFoiUnimed && escolheuEspecialidadeUnimed) {
          const UNIMED_REGRAS_1 = `Perfeito! Para que eu possa verificar a nossa grade fixa e dar andamento ao seu agendamento, precisamos alinhar os pontos do plano:

1️⃣ Você já possui o encaminhamento do médico? (Qualquer médico, como clínico geral ou pediatra, pode emitir essa guia).

2️⃣ A Unimed já autorizou esse atendimento? O médico dá uma guia (como uma receita), mas precisamos que a Unimed faça a liberação dela para nós.`;

          const UNIMED_REGRAS_2 = `💡 Caso precise entrar em contato com eles para verificar sua autorização ou solicitar a liberação, aqui estão os contatos oficiais:

Telefone Unimed Vitória: (27) 3134-5000

Telefone Gvix: (27) 2464-0080

SAC Nacional Unimed: 0800 026 0080 ou 0800 016 6633`;

          const UNIMED_DADOS = `Se você já tiver tudo certinho, irei te encaminhar para atendimento e, por favor, será necessário que me envie:

Nome completo do paciente:

Número da carteirinha da Unimed:

Foto da guia de autorização (se houver):

Encaminhamento se houver:

Com todos esses dados, nossa equipe vai validar sua elegibilidade e agendar o seu horário!`;

          const UNIMED_FECHAMENTO = `Enquanto fazemos o seu direcionamento, que tal acompanhar a gente de perto? Segue o nosso perfil no Instagram @acquadesenvolver para ficar por dentro de todas as novidades e dicas de saúde! 🌟

Ah, e lembre-se: a sua opinião é muito importante para nós. Caso precise, fale sempre com o nosso canal oficial de Ouvidoria pelo e-mail: ouvidoria.acquadesenvolver@gmail.com.`;

          await sendMessage(conversationId, UNIMED_REGRAS_1);
          log({ tipo: 'unimed_agendamento_parte_enviada', conversationId, parte: 1 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, UNIMED_REGRAS_2);
          log({ tipo: 'unimed_agendamento_parte_enviada', conversationId, parte: 2 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, UNIMED_DADOS);
          log({ tipo: 'unimed_agendamento_parte_enviada', conversationId, parte: 3 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, UNIMED_FECHAMENTO);
          log({ tipo: 'unimed_agendamento_parte_enviada', conversationId, parte: 4 });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_REGRAS_1 });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_REGRAS_2 });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_DADOS });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_FECHAMENTO });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente escolheu especialidade pelo fluxo Unimed comum. Validar elegibilidade, autorização, carteirinha, guia e encaminhamento.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'unimed_transfer_canonico', conversationId, equipe: 'Recepção' });
          log({ tipo: 'unimed_agendamento_dados_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: UNIMED comum — cliente confirmou direcionamento para Recepcao.
      if (ehConfirmacaoUsuario(texto) || /\b(direcion[a-z]*|encaminh[a-z]*|recep[çc][aã]o|atendimento)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiPermissaoUnimed = ultimaSofia && typeof ultimaSofia.content === 'string'
                                         && ultimaSofia.content.includes('Posso te direcionar para a Recepção para dar continuidade?');
        if (ultimaFoiPermissaoUnimed) {
          const UNIMED_FECHAMENTO = `Enquanto fazemos o seu direcionamento, que tal acompanhar a gente de perto? Segue o nosso perfil no Instagram @acquadesenvolver para ficar por dentro de todas as novidades e dicas de saúde! 🌟

Ah, e lembre-se: a sua opinião é muito importante para nós. Caso precise, fale sempre com o nosso canal oficial de Ouvidoria pelo e-mail: ouvidoria.acquadesenvolver@gmail.com.`;
          await sendMessage(conversationId, UNIMED_FECHAMENTO);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: UNIMED_FECHAMENTO });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente confirmou direcionamento após fluxo Unimed comum. Validar elegibilidade, autorização, carteirinha, guia e encaminhamento.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'unimed_transfer_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: AVALIACAO NEUROPSICOLOGICA — pergunta direta sobre plano/cobertura.
      if (ehAvaliacaoNeuropsicologica(texto) && querPlanoNeuro(texto)) {
        const NEURO_PLANO_DIRETO = `Perfeito! Para Avaliação Neuropsicológica por Plano de Saúde, precisamos verificar se o seu convênio possui cobertura para esse procedimento.

Também é obrigatório ter o pedido médico em mãos para a liberação das sessões pelo convênio.

Vou direcionar sua conversa para a nossa recepção, que vai conferir o seu plano, validar a documentação e te orientar sobre a disponibilidade de agenda. Um momento, por favor... 💙`;
        await sendMessage(conversationId, NEURO_PLANO_DIRETO);
        estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
        estado.mensagens.push({ role: 'assistant', content: NEURO_PLANO_DIRETO });
        estado.pausado = true;
        estado.aguardandoAtendente = true;
        estado.contadorAvisoEspera = 0;
        estado.equipePendente = 'Recepção';
        conversa.set(convKey, estado);
        try {
          await postPrivateNote(conversationId, 'Cliente perguntou diretamente sobre Avaliação Neuropsicológica por plano/cobertura. Recepção deve verificar cobertura, pedido médico, documentação e agenda.');
        } catch (err) {
          log({ tipo: 'nota_erro', conversationId, erro: err.message });
        }
        await enviarRodapeTransferencia(conversationId, estado);
        await assignTeam(conversationId, 'Recepção');
        log({ tipo: 'neuro_plano_canonico', conversationId, texto, direto: true });
        return;
      }

      // Atalho deterministico: AVALIACAO NEUROPSICOLOGICA — mensagem inicial.
      if (ehAvaliacaoNeuropsicologica(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('realiza a Avaliação Neuropsicológica tanto Adulto como Infantil');
        if (!jaMandou) {
          const NEURO_INICIAL_1 = `Ok, entendi perfeitamente a sua dúvida. A clínica Acqua Desenvolver realiza a Avaliação Neuropsicológica tanto Adulto como Infantil! 🧠✨`;
          const NEURO_INICIAL_2 = `Explicando de forma rápida, esse procedimento é um processo detalhado que utiliza testes específicos, escalas e entrevistas para investigar as funções cognitivas, comportamentais e emocionais do paciente.

A Avaliação Neuropsicológica é um processo realizado por psicólogo/neuropsicólogo especializado e a avaliação geralmente inclui:
* Entrevista de anamnese;
* Aplicação de testes e instrumentos específicos;
* Análise clínica dos resultados;
* Elaboração do laudo;
* Devolutiva para a família/paciente.

O número de encontros pode variar de acordo com a idade e a demanda apresentada.`;
          const NEURO_INICIAL_3 = `Para darmos início a essa avaliação por aqui, as regras funcionam assim:

Por Plano de Saúde: É obrigatório ter o pedido médico em mãos para a liberação das sessões pelo convênio.

No formato Particular: É necessário apresentar o pedido médico ou o encaminhamento escolar.

Para que eu possa verificar a disponibilidade de vagas e te passar as informações corretas sobre avaliação, o atendimento será por Plano de Saúde (será verificado se seu plano tem cobertura) ou no formato Particular?`;
          const mensagem1 = comApresentacao(estado, 'nossa Avaliação Neuropsicológica', NEURO_INICIAL_1);
          await sendMessage(conversationId, mensagem1);
          log({ tipo: 'neuro_inicial_parte_enviada', conversationId, parte: 1 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, NEURO_INICIAL_2);
          log({ tipo: 'neuro_inicial_parte_enviada', conversationId, parte: 2 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, NEURO_INICIAL_3);
          log({ tipo: 'neuro_inicial_parte_enviada', conversationId, parte: 3 });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagem1 });
          estado.mensagens.push({ role: 'assistant', content: NEURO_INICIAL_2 });
          estado.mensagens.push({ role: 'assistant', content: NEURO_INICIAL_3 });
          conversa.set(convKey, estado);
          log({ tipo: 'neuro_inicial_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: TERAPIA CLINICA — mensagem inicial.
      const TEXTO_TERAPIA_CLINICA =
        /\b(terapias?\s*cl[ií]nicas?|atendimento\s*cl[ií]nico|psicologia|psic[oó]log[ao]|fono(audiologia|audi[oó]log[ao])?|fonoadiologia|terapia\s*ocupacional|terapeuta\s*ocupacional|ocupacional|psicomotricidade|psicomotricista|psicopedagogia|psicopedagog[ao])\b/i.test(texto)
        || temPalavraSimilar(texto, 'psicologia', 2)
        || temPalavraSimilar(texto, 'fonoaudiologia', 2)
        || temPalavraSimilar(texto, 'psicomotricidade', 2)
        || temPalavraSimilar(texto, 'psicopedagogia', 2);
      if (TEXTO_TERAPIA_CLINICA) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Nós realizamos esse atendimento clínico aqui na Acqua Desenvolver');
        if (!jaMandou) {
          const TERAPIA_CLINICA_INICIAL = `Ok, entendi perfeitamente a sua demanda. Nós realizamos esse atendimento clínico aqui na Acqua Desenvolver!

Para eu te passar mais informações, o seu atendimento clínico será por plano de saúde ou no formato particular?`;
          const mensagemFinal = comApresentacao(estado, 'nosso atendimento clínico', TERAPIA_CLINICA_INICIAL);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'terapia_clinica_inicial_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: FISIOTERAPIA — mensagem inicial.
      const TEXTO_FISIOTERAPIA =
        (/\b(fisi?oterapia|fisio|fisioterapeuta|reabilita[çc][aã]o|dor(es)?\s*(muscular(es)?|na\s*coluna|no\s*joelho|no\s*ombro)?)\b/i.test(texto)
          || temPalavraSimilar(texto, 'fisioterapia', 2)
          || temPalavraSimilar(texto, 'fisoterapia', 2))
        && !/\b(hidroterapia|hidro|hidrogin[aá]stica|aqu[aá]tica|piscina|massagem|ventosa(terapia)?|terapias?\s*integrativas?|muscula[çc][aã]o)\b/i.test(texto);
      if (TEXTO_FISIOTERAPIA) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('nosso serviço de fisioterapia')
                         && ultimaSofia.content.includes('formato Particular ou através de algum Plano de Saúde');
        if (!jaMandou) {
          const FISIOTERAPIA_INICIAL = `Entendi, você optou pelo nosso serviço de fisioterapia, e sei o quanto o cuidado e a reabilitação física são importantes para que você recupere o seu bem-estar, a sua mobilidade e viva sem dor. Nossa equipe de fisioterapia está aqui para te apoiar em cada etapa da sua recuperação. 🩹✨

O grande diferencial da nossa clínica é o nosso conceito de cuidado integrado e humanizado, focado em entender o seu histórico e tratar o seu corpo de forma individualizada. Além disso, oferecemos horários super flexíveis para facilitar a sua rotina de tratamento: funcionamos de segunda a sexta, das 7h às 21h, e aos sábados, das 7h às 13h.

Para que eu possa te direcionar ao fluxo certinho do nosso setor de fisioterapia, me informe por favor: você deseja realizar o seu atendimento no formato Particular ou através de algum Plano de Saúde?`;
          const mensagemFinal = comApresentacao(estado, 'nossa Fisioterapia', FISIOTERAPIA_INICIAL);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'fisioterapia_inicial_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: NUTRICAO — mensagem inicial.
      const TEXTO_NUTRICAO =
        /\b(nutri[çc][aã]o|nutricionista|nutricional|dieta|aliment[aá][çc][aã]o)\b/i.test(texto)
        || temPalavraSimilar(texto, 'nutricao')
        || temPalavraSimilar(texto, 'nutricionista');
      if (TEXTO_NUTRICAO) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('nosso atendimento em Nutrição é totalmente personalizado');
        if (!jaMandou) {
          const NUTRICAO_INICIAL = `Que excelente decisão! Cuidar da alimentação e investir na sua nutrição é o passo principal para ter mais energia, saúde e qualidade de vida. 🍎✨

Aqui na clínica Acqua Desenvolver, nosso atendimento em Nutrição é totalmente personalizado para os seus objetivos e rotina.

Para que eu possa te direcionar ao fluxo certinho, me conta: você deseja realizar o seu atendimento no formato Particular ou através de algum Plano de Saúde?

Aproveito também para te convidar a nos acompanhar via Instagram @acquadesenvolver.`;
          const mensagemFinal = comApresentacao(estado, 'nossa Nutrição', NUTRICAO_INICIAL);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'nutricao_inicial_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: cliente menciona UM plano de saude isoladamente.
      // Dispara so se nao tem nome de servico especifico junto (caso contrario, deixa LLM responder).
      // gpt-4o-mini compacta listas longas se for transcrever; o atalho garante texto canonico literal.
      const PLANO_REGEX = {
        'Unimed': /\bunimed\b/i,
        'ArcelorMittal': /\barcelor(\s*mittal)?\b/i,
        'Petrobras': /\bpetrobras\b/i,
        'Meridional': /\bmeridional\b/i,
        'Bluzz': /\bbluzz\b/i,
        'Funssest': /\bfunssest\b/i,
      };
      const TEM_SERVICO = /\b(fisio(terapia)?|fono(audio(logia)?)?|psico(logia)?|psicopedagogia|psicomotricidade|terapia\s*ocupacional|\bto\b|nutri[çc][aã]o|avalia[çc][aã]o\s*neuropsico|hidroterapia|hidroginastica|pilates|muscula[çc][aã]o|estimula[çc][aã]o\s*motora|terapias?\s*integrativas?|massagem|ventosa(terapia)?|aba|nexus)\b/i;
      let planoIsolado = null;
      for (const [nome, re] of Object.entries(PLANO_REGEX)) {
        if (re.test(texto)) { planoIsolado = nome; break; }
      }
      if (planoIsolado && !TEM_SERVICO.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const planoLabel = PLANOS_COBERTURA[planoIsolado].nome;
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes(`aceitamos ${planoLabel}`);
        if (!jaMandou) {
          const detalhe = planoDetalhado(planoIsolado);
          if (detalhe) {
            await sendMessage(conversationId, detalhe);
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: detalhe });
            conversa.set(convKey, estado);
            log({ tipo: 'plano_canonico', conversationId, plano: planoIsolado, texto });
            return;
          }
        }
      }

      // Atalho deterministico: TERAPIAS INTEGRATIVAS — Massagem Terapeutica e Ventosaterapia.
      const TEXTO_TERAPIAS_INTEGRATIVAS =
        /\b(terapias?\s*integrativas?|integrativ[ao]s?|massagem(\s*terap[eê]utica)?|ventosa(terapia)?|ventosaterapia)\b/i.test(texto)
        || temPalavraSimilar(texto, 'massagem')
        || temPalavraSimilar(texto, 'ventosaterapia')
        || temPalavraSimilar(texto, 'integrativa');
      if (TEXTO_TERAPIAS_INTEGRATIVAS) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Cuidar do corpo e aliviar as tensões com as nossas Terapias Integrativas');
        if (!jaMandou) {
          const TERAPIAS_INTEGRATIVAS_INFO = `Excelente escolha! Cuidar do corpo e aliviar as tensões com as nossas Terapias Integrativas é um investimento essencial para a sua qualidade de vida. ✨

Aqui na clínica Acqua Desenvolver, esses serviços são realizados com toda a segurança e cuidado pelo nosso setor de Fisioterapia. Olha como funciona cada uma:

Massagem Terapêutica: Uma técnica manual focada em liberar pontos de tensão muscular, aliviar dores contraturais e proporcionar um relaxamento profundo para o corpo todo.

Ventosaterapia: Utiliza copos de sucção na pele para melhorar a circulação sanguínea, oxigenar os tecidos e acelerar a recuperação muscular, sendo excelente para dores crônicas e fadiga.

Nosso atendimento funciona de segunda a sexta, das 7h às 21h, e aos sábados, das 7h às 13h.

Que tal agendar uma sessão com a nossa equipe de fisioterapia para renovar as suas energias? Qual o melhor dia e horário para você?`;
          const mensagemFinal = comApresentacao(estado, 'nossas Terapias Integrativas', TERAPIAS_INTEGRATIVAS_INFO);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'terapias_integrativas_info_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: TERAPIAS INTEGRATIVAS — agendar ou saber valores.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiTerapiasIntegrativas = ultimaSofia && typeof ultimaSofia.content === 'string'
                                              && ultimaSofia.content.includes('Qual o melhor dia e horário para você?');
        const TEXTO_QUER_AGENDAR_OU_VALORES =
          /\b(valor(es)?|pre[çc]o(s)?|pacote(s)?|quanto|fechar)\b/i.test(texto)
          || ehRespostaAgendamento(texto);
        if (ultimaFoiTerapiasIntegrativas && TEXTO_QUER_AGENDAR_OU_VALORES) {
          const TERAPIAS_INTEGRATIVAS_TRANSFER = `Perfeito! Cuidar do seu bem-estar é a melhor decisão. 🌟

Para te passar todos os detalhes de valores e alinhar o melhor horário com o profissional da fisioterapia, por favor, aguarde só um instante enquanto eu te direciono. Só um momento... 💙`;
          await sendMessage(conversationId, TERAPIAS_INTEGRATIVAS_TRANSFER);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: TERAPIAS_INTEGRATIVAS_TRANSFER });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'terapias_integrativas_transfer_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: TotalPass info canonica.
      // gpt-4o-mini omite secoes (Guia Pratico, Regras de Ouro) ao parafrasear o texto longo.
      // Quando cliente menciona TotalPass / TP3-9, mando o texto completo direto.
      // Fuzzy('total', 1) pega typos de "Total" sem "pass" (ex: "totoal", "totl", "tutal")
      // — caso o cliente meta a primeira palavra errada antes de digitar "pass".
      if (/\btot[\w\s]{0,5}p[áa]ss?\b|\btp\s*[3-9]\b/i.test(texto)
          || temPalavraSimilar(texto, 'totalpass')
          || temPalavraSimilar(texto, 'total', 1)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        // Apos split: ultima msg apos sequencia P1+P2 e' a P2 (com "Ficou clara a explicação").
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Ficou clara a explicação');
        if (!jaMandou) {
          await sendMessage(conversationId, TOTALPASS_INFO);
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, TOTALPASS_INFO_P2);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: TOTALPASS_INFO });
          estado.mensagens.push({ role: 'assistant', content: TOTALPASS_INFO_P2 });
          conversa.set(convKey, estado);
          log({ tipo: 'totalpass_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: TOTALPASS + PILATES + cliente confirma direcionamento.
      // Gating: ultima Sofia foi info do TotalPass + historico tem contexto Pilates + cliente confirma.
      // Manda frase curta + transfere pra team pilates (Sandro).
      if (ehConfirmacaoUsuario(texto) || /\b(direcion[a-z]*|encaminh[a-z]*|atendente|especialista|humano|fala(r)?\s*com)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        // Apos split: ultima msg apos sequencia TOTALPASS_INFO P1+P2 e' a P2 (com "Ficou clara a explicação").
        const ultimaFoiTotalpassInfo = ultimaSofia && typeof ultimaSofia.content === 'string'
                                        && ultimaSofia.content.includes('Ficou clara a explicação');
        const contextoPilates = estado.mensagens.some(m =>
          m.role === 'assistant'
          && typeof m.content === 'string'
          && m.content.includes('Aqui no Pilates trabalhamos')
        );
        if (ultimaFoiTotalpassInfo && contextoPilates) {
          const TOTALPASS_PILATES_TRANSFER_P1 = `Perfeito! Você tomou uma excelente decisão e tenho certeza de que vai adorar a experiência.

Por favor, aguarde só um instante enquanto eu te direciono para falar direto com o nosso instrutor Sandro. Ele vai dar continuidade ao seu atendimento para alinhar os melhores dias e horários para a sua aula experimental.

Por favor, clique no link abaixo para falar com ele:
📲 Falar com o Instrutor Sandro: https://wa.me/5527998114371`;
          const TOTALPASS_PILATES_TRANSFER_P2 = `Enquanto fazemos o seu direcionamento, que tal acompanhar a gente de perto? Segue o nosso perfil no Instagram @acquadesenvolver para ficar por dentro de todas as novidades e dicas de saúde! 🌟

Ah, e lembre-se: a sua opinião é muito importante para nós. Caso precise, fale sempre com o nosso canal oficial de Ouvidoria pelo e-mail: ouvidoria.acquadesenvolver@gmail.com.`;
          await sendMessage(conversationId, TOTALPASS_PILATES_TRANSFER_P1);
          log({ tipo: 'totalpass_pilates_transfer_parte_enviada', conversationId, parte: 1 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, TOTALPASS_PILATES_TRANSFER_P2);
          log({ tipo: 'totalpass_pilates_transfer_parte_enviada', conversationId, parte: 2 });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: TOTALPASS_PILATES_TRANSFER_P1 });
          estado.mensagens.push({ role: 'assistant', content: TOTALPASS_PILATES_TRANSFER_P2 });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Pilates';
          conversa.set(convKey, estado);
          await assignTeam(conversationId, 'pilates');
          log({ tipo: 'totalpass_pilates_transfer_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: PILATES — saudacao inicial canonica.
      // gpt-4o-mini parafraseia o texto canonico do PROMPT_PILATES.
      // Quando cliente menciona Pilates (com tolerancia a erros de digitacao), mando o texto fixo.
      const PILATES_GREETING = 'Olá! Que bom que você tem interesse nas nossas aulas de Pilates aqui na Acqua Desenvolver. 😊 Aqui no Pilates trabalhamos com atendimento Particular e também com parcerias via Gympass e TotalPass. Me conta qual dessas opções te interessa pra eu te direcionar do jeito certo?';
      if (/\b(pilates|pilatis|pilattes|piltaes|pilattis)\b/i.test(texto) || temPalavraSimilar(texto, 'pilates')) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Aqui no Pilates trabalhamos com atendimento Particular');
        if (!jaMandou) {
          const mensagemFinal = comApresentacao(estado, 'nosso Pilates', PILATES_GREETING);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'pilates_greeting_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: PILATES PARTICULAR — cliente escolheu modalidade Particular.
      // Dispara no greeting de Pilates ou quando o cliente volta de Wellhub/TotalPass e pergunta pelo particular.
      // Manda texto fixo novo + pergunta dia/horario antes de transferir para Sandro.
      if (/\bparticular(es)?\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const contextoPilates = historicoSofiaContem(estado, [
          'Aqui no Pilates trabalhamos com atendimento Particular',
          'nossas aulas de Pilates aqui na Acqua Desenvolver',
        ]);
        const jaExplicouParticular = historicoSofiaContem(estado, 'Para a modalidade de Pilates Particular');
        const ultimaFoiPilatesParticular = ultimaSofia && typeof ultimaSofia.content === 'string'
                                           && ultimaSofia.content.includes('Para a modalidade de Pilates Particular');
        if (contextoPilates && !jaExplicouParticular && !ultimaFoiPilatesParticular) {
          const PILATES_PARTICULAR_RESPOSTA = `Que ótima escolha! Cuidar de si mesmo e investir na sua saúde e bem-estar é o melhor caminho. 💙

Para a modalidade de Pilates Particular, nós trabalhamos com planos de investimento mensais e trimestrais, pensados para se ajustarem à sua rotina.

Antes de definirmos os detalhes, que tal vivenciar essa experiência? Nós sempre sugerimos agendar uma aula experimental, sem nenhum custo adicional. Assim, você conhece o nosso espaço, nossa equipe e sente de perto os benefícios do Pilates.

Nosso atendimento funciona de segunda a sexta, das 7h às 21h, e aos sábados, das 7h às 13h. Qual o melhor dia e horário para reservarmos a sua aula?`;
          await sendMessage(conversationId, PILATES_PARTICULAR_RESPOSTA);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: PILATES_PARTICULAR_RESPOSTA });
          conversa.set(convKey, estado);
          log({ tipo: 'pilates_particular_info_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: PILATES PARTICULAR — cliente escolheu reservar a aula experimental.
      // Gating: a ultima mensagem da Sofia precisa ser a pergunta de dia/horario do particular.
      {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiPerguntaAgendaPilates = ultimaSofia && typeof ultimaSofia.content === 'string'
                                                && ultimaSofia.content.includes('Qual o melhor dia e horário para reservarmos a sua aula');
        if (ultimaFoiPerguntaAgendaPilates && ehRespostaAgendamento(texto)) {
          const PILATES_SANDRO_TRANSFER_P1 = `Perfeito! Você tomou uma excelente decisão e tenho certeza de que vai adorar a experiência.

Por favor, aguarde só um instante enquanto eu te direciono para falar direto com o nosso instrutor Sandro. Ele vai dar continuidade ao seu atendimento para alinhar os melhores dias e horários para a sua aula experimental.

Por favor, clique no link abaixo para falar com ele:
📲 Falar com o Instrutor Sandro: https://wa.me/5527998114371`;

          const PILATES_SANDRO_TRANSFER_P2 = `Enquanto fazemos o seu direcionamento, que tal acompanhar a gente de perto? Segue o nosso perfil no Instagram @acquadesenvolver para ficar por dentro de todas as novidades e dicas de saúde! 🌟

Ah, e lembre-se: a sua opinião é muito importante para nós. Caso precise, fale sempre com o nosso canal oficial de Ouvidoria pelo e-mail: ouvidoria.acquadesenvolver@gmail.com.`;
          await sendMessage(conversationId, PILATES_SANDRO_TRANSFER_P1);
          log({ tipo: 'pilates_sandro_transfer_parte_enviada', conversationId, parte: 1 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, PILATES_SANDRO_TRANSFER_P2);
          log({ tipo: 'pilates_sandro_transfer_parte_enviada', conversationId, parte: 2 });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: PILATES_SANDRO_TRANSFER_P1 });
          estado.mensagens.push({ role: 'assistant', content: PILATES_SANDRO_TRANSFER_P2 });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Pilates';
          conversa.set(convKey, estado);
          await assignTeam(conversationId, 'pilates');
          log({ tipo: 'pilates_sandro_transfer_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: HIDROGINASTICA — saudacao inicial canonica.
      // Quando cliente menciona hidroginastica (com tolerancia a typos), mando texto fixo
      // com a descricao do servico + pergunta de modalidade (Particular / Wellhub / TotalPass).
      const HIDRO_GREETING = `Excelente escolha! 🌊 A nossa Hidroginástica é realizada em água aquecida, garantindo muito mais conforto.

É uma atividade de baixo impacto, mas com resultados incríveis: fortalece os músculos, melhora o condicionamento cardiovascular e pode queimar até 500 kcal por hora! É ideal para todas as idades, promovendo saúde e bem-estar em um ambiente acolhedor.

Para que eu possa te orientar melhor: você gostaria de conhecer nossos pacotes particulares ou utiliza as parcerias Wellhub (Gympass) ou TotalPass?`;
      if (/\b(hidrogin[áa]stica|idrogin[áa]stica|hidroginastia|hidrogimnastica)\b/i.test(texto) || temPalavraSimilar(texto, 'hidroginastica')) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('A nossa Hidroginástica é realizada em água aquecida');
        if (!jaMandou) {
          const mensagemFinal = comApresentacao(estado, 'nossa Hidroginástica', HIDRO_GREETING);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'hidro_greeting_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: HIDROGINASTICA PARTICULAR — cliente escolheu modalidade Particular.
      // Gating: ultima mensagem da Sofia precisa ser a saudacao de Hidro.
      // Manda texto fixo com horarios + pergunta sobre valores.
      if (/\bparticular(es)?\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiGreetingHidro = ultimaSofia && typeof ultimaSofia.content === 'string'
                                        && ultimaSofia.content.includes('A nossa Hidroginástica é realizada em água aquecida');
        if (ultimaFoiGreetingHidro) {
          const HIDRO_PARTICULAR_RESPOSTA = `Excelente! O grande diferencial da Acqua Desenvolver é o nosso atendimento personalizado com turmas reduzidas de apenas 3 alunos, garantindo maior atenção, cuidado humano e qualidade em cada aula. 💙

Para você encaixar seu horário, já estou apresentando nosso funcionamento para essa modalidade:

🗓️ Segunda a Quinta: 07h às 20h30
🗓️ Sexta: 07h às 16h20
🗓️ Sábado: 07h às 13h (verificar disponibilidade)

Você gostaria de saber os nossos valores e pacotes do atendimento particular?`;
          await sendMessage(conversationId, HIDRO_PARTICULAR_RESPOSTA);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: HIDRO_PARTICULAR_RESPOSTA });
          conversa.set(convKey, estado);
          log({ tipo: 'hidro_particular_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: HIDRO VALORES — cliente perguntou valores/pacotes
      // apos o greeting de Hidroginastica OU apos escolher Particular.
      // Primeiro pede permissao para encaminhar; so transfere depois da confirmacao.
      const TEXTO_QUER_VALORES_HIDRO = /\b(sim|claro|pode|quero|aceito|isso|gostaria|por\s*favor|valores?|informa[çc][õo]es?|info|pre[çc]os?|or[çc]amentos?|saber\s*mais|mais\s*infor|pacotes?)\b/i.test(texto);
      const TEXTO_PEDE_AGENDAMENTO_HIDRO = /\b(agendar|agendo|marcar|marca|aula\s*experimental|experimental)\b/i.test(texto);
      if (TEXTO_QUER_VALORES_HIDRO && !TEXTO_PEDE_AGENDAMENTO_HIDRO) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiGreetingHidro = ultimaSofia && typeof ultimaSofia.content === 'string'
                                        && ultimaSofia.content.includes('A nossa Hidroginástica é realizada em água aquecida');
        const ultimaFoiHidroParticular = ultimaSofia && typeof ultimaSofia.content === 'string'
                                          && ultimaSofia.content.includes('turmas reduzidas de apenas 3 alunos');
        if (ultimaFoiGreetingHidro || ultimaFoiHidroParticular) {
          const HIDRO_VALORES_PERMISSAO = `Para te passar os valores certinhos da Hidroginástica e verificar qual pacote se encaixa melhor na sua rotina, vou te direcionar para a nossa recepção. 💙

Eles conseguem confirmar as opções disponíveis, horários e condições atuais.

Posso te encaminhar agora?`;
          await sendMessage(conversationId, HIDRO_VALORES_PERMISSAO);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: HIDRO_VALORES_PERMISSAO });
          conversa.set(convKey, estado);
          log({ tipo: 'hidro_valores_permissao_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: HIDRO VALORES — cliente confirmou encaminhamento.
      if (ehConfirmacaoUsuario(texto) || /\b(encaminh[a-z]*|direcion[a-z]*|recep[çc][aã]o)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiPermissaoValoresHidro = ultimaSofia && typeof ultimaSofia.content === 'string'
                                                && ultimaSofia.content.includes('valores certinhos da Hidroginástica');
        if (ultimaFoiPermissaoValoresHidro) {
          const HIDRO_TRANSFER_CONFIRMACAO = `Perfeito! Vou te direcionar para a nossa recepção agora. Um momento, por favor... 💙`;
          await sendMessage(conversationId, HIDRO_TRANSFER_CONFIRMACAO);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: HIDRO_TRANSFER_CONFIRMACAO });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          try {
            await postPrivateNote(conversationId, 'Cliente pediu valores de Hidroginástica. Recepção deve informar pacotes, horários disponíveis e condições atuais.');
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'hidro_valores_transfer_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: WELLHUB / GYMPASS — informacao inicial canonica.
      // Generico — fira sempre que cliente mencionar wellhub/gympass (em qualquer fluxo).
      // No contexto de Pilates, envia a sequencia completa direto: inicial + passo-a-passo + dicas.
      const WELLHUB_INICIAL_TXT = 'Sim, atendemos via Wellhub (Gympass). Atualmente, nosso espaço está disponível para alunos a partir do plano Silver. Para garantir sua vaga, basta realizar o agendamento prévio pelo aplicativo. Posso te ajudar a orientar melhor sobre esse agendamento, você gostaria?';
      const WELLHUB_PILATES_INICIAL_TXT = 'Sim, atendemos via Wellhub (Gympass). Atualmente, nosso espaço está disponível para alunos a partir do plano Silver. Para garantir sua vaga, basta realizar o agendamento prévio pelo aplicativo. Vou te mandar o passo a passo para você conseguir agendar certinho. 💙';
      if (/\bwel+\s*h?u?b+[eé]?\b|\bg[yi]m\s*p[aá]ss?\b|\bjim\s*p[aá]ss?\b/i.test(texto) || temPalavraSimilar(texto, 'wellhub') || temPalavraSimilar(texto, 'gympass')) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Sim, atendemos via Wellhub');
        if (!jaMandou) {
          const contextoPilates = historicoSofiaContem(estado, [
            'Aqui no Pilates trabalhamos com atendimento Particular',
            'nossas aulas de Pilates aqui na Acqua Desenvolver',
          ]);
          if (contextoPilates) {
            await sendMessage(conversationId, WELLHUB_PILATES_INICIAL_TXT);
            log({ tipo: 'wellhub_pilates_parte_enviada', conversationId, parte: 1 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, WELLHUB_PASSO_A_PASSO);
            log({ tipo: 'wellhub_pilates_parte_enviada', conversationId, parte: 2 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, WELLHUB_PASSO_A_PASSO_P2);
            log({ tipo: 'wellhub_pilates_parte_enviada', conversationId, parte: 3 });
            await sleep(INTERVALO_MENSAGENS_MS);
            await sendMessage(conversationId, WELLHUB_PASSO_A_PASSO_P3);
            log({ tipo: 'wellhub_pilates_parte_enviada', conversationId, parte: 4 });
            estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
            estado.mensagens.push({ role: 'assistant', content: WELLHUB_PILATES_INICIAL_TXT });
            estado.mensagens.push({ role: 'assistant', content: WELLHUB_PASSO_A_PASSO });
            estado.mensagens.push({ role: 'assistant', content: WELLHUB_PASSO_A_PASSO_P2 });
            estado.mensagens.push({ role: 'assistant', content: WELLHUB_PASSO_A_PASSO_P3 });
            conversa.set(convKey, estado);
            log({ tipo: 'wellhub_pilates_completo_canonico', conversationId, texto });
            return;
          }
          await sendMessage(conversationId, WELLHUB_INICIAL_TXT);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: WELLHUB_INICIAL_TXT });
          conversa.set(convKey, estado);
          log({ tipo: 'wellhub_inicial_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: WELLHUB passo-a-passo canonico.
      // Gating: ultima mensagem da Sofia precisa ser a wellhub_inicial E cliente confirma.
      // Manda 2 mensagens (passo-a-passo + dicas/modalidades) com sleep entre.
      // Regex `si+m+` tolera "simm", "siim", "siiim" sem disparar em "simples"/"simbolo" (word boundary segura).
      if (ehConfirmacaoUsuario(texto) || /\b(manda|mande|envia|envie|me\s*explica)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiWellhubInicial = ultimaSofia && typeof ultimaSofia.content === 'string'
                                         && ultimaSofia.content.includes('Sim, atendemos via Wellhub');
        if (ultimaFoiWellhubInicial) {
          await sendMessage(conversationId, WELLHUB_PASSO_A_PASSO);
          log({ tipo: 'wellhub_passo_parte_enviada', conversationId, parte: 1 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, WELLHUB_PASSO_A_PASSO_P2);
          log({ tipo: 'wellhub_passo_parte_enviada', conversationId, parte: 2 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, WELLHUB_PASSO_A_PASSO_P3);
          log({ tipo: 'wellhub_passo_parte_enviada', conversationId, parte: 3 });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: WELLHUB_PASSO_A_PASSO });
          estado.mensagens.push({ role: 'assistant', content: WELLHUB_PASSO_A_PASSO_P2 });
          estado.mensagens.push({ role: 'assistant', content: WELLHUB_PASSO_A_PASSO_P3 });
          conversa.set(convKey, estado);
          log({ tipo: 'wellhub_passo_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: WELLHUB completo + agradecimento.
      // Evita que "obrigado"/"valeu"/"ok" apos o passo-a-passo vire transferencia humana.
      if (ehAgradecimentoOuEncerramentoLeve(texto)) {
        const concluiuWellhub = historicoSofiaContem(estado, 'Outras Modalidades Disponíveis', 6)
          || historicoSofiaContem(estado, 'Escolha a sua modalidade e venha cuidar da sua saúde com a gente!', 6);
        if (concluiuWellhub) {
          await sendMessage(conversationId, MSG_AGRADECIMENTO_SEM_TRANSFERENCIA);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: MSG_AGRADECIMENTO_SEM_TRANSFERENCIA });
          conversa.set(convKey, estado);
          log({ tipo: 'wellhub_agradecimento_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: ESTIMULACAO MOTORA AQUATICA / ATIVIDADE AQUATICA INFANTIL.
      // Garante apresentacao em cold open e evita cair no agente generico de servicos.
      const TEXTO_ESTIMULACAO_AQUATICA =
        /\b(estimul(a[cç][aã]o|acao)\s*(motora\s*)?(aqu[aá]tica|aquatica)|motora\s*aqu[aá]tica|atividade\s*aqu[aá]tica\s*infantil)\b/i.test(texto)
        || (temPalavraSimilar(texto, 'estimulacao', 2) && temPalavraSimilar(texto, 'aquatica', 2));
      if (TEXTO_ESTIMULACAO_AQUATICA) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('A Estimulação Motora Aquática');
        if (!jaMandou) {
          const ESTIMULACAO_AQUATICA_GREETING = `A Estimulação Motora Aquática, também chamada aqui de Atividade Aquática Infantil, não é uma aula de natação comum.

É uma prática individual e personalizada na piscina aquecida, voltada especialmente para crianças e bebês, com foco no desenvolvimento motor, sensorial e cognitivo.

Ela ajuda a despertar percepções táteis, visuais, auditivas e sinestésicas, trabalhando equilíbrio, postura, ritmo, força, coordenação motora e lateralidade de forma lúdica e segura.

Nossa piscina é pequena e acolhedora, com até 2 alunos por turma, permitindo um olhar muito próximo para cada criança.

Você gostaria de informações sobre valores ou prefere agendar a aula experimental, que é obrigatória para iniciarmos?`;
          const mensagemFinal = comApresentacao(estado, 'nossa Estimulação Motora Aquática', ESTIMULACAO_AQUATICA_GREETING);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'estimulacao_aquatica_greeting_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: ESTIMULACAO MOTORA AQUATICA — valores/agendamento/info.
      const TEXTO_INTERESSE_ESTIMULACAO =
        /\b(valores?|informa[çc][õo]es?|info|pre[çc]os?|or[çc]amentos?|saber\s*mais|mais\s*infor|pacotes?|agendar|agendo|marcar|marca|aula\s*experimental|experimental)\b/i.test(texto)
        || ehConfirmacaoUsuario(texto)
        || ehRespostaAgendamento(texto);
      if (TEXTO_INTERESSE_ESTIMULACAO) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiEstimAquatica = ultimaSofia && typeof ultimaSofia.content === 'string'
                                        && ultimaSofia.content.includes('A Estimulação Motora Aquática');
        if (ultimaFoiEstimAquatica) {
          const ESTIMULACAO_AQUATICA_INFO = `Entendido! Vou te direcionar agora mesmo para a nossa equipe, que vai te passar os valores, horários disponíveis e detalhes da aula experimental.

Ficamos muito felizes com seu interesse em trazer sua criança para se desenvolver conosco! Antes de transferir, confira nossas regras de segurança da piscina:

Aula Experimental: É obrigatória antes da matrícula para avaliarmos a altura da criança em relação ao fundo da piscina (1,40m) e sua adaptação.

Responsável: Um adulto deve permanecer na área da piscina durante toda a aula. Para crianças de 1 a 3 anos, o responsável deve estar dentro da água.

Segurança: Crianças com menos de 1,20m de altura devem usar colete ou braçadeiras (obrigatório).

Higiene: É necessário traje de banho, touca (vendemos no Estúdio Acqua) e ducha completa antes de entrar.

Além das atividades aquáticas, oferecemos Pilates e Musculação Terapêutica. Se quiser saber mais, é só falar! Siga-nos no Instagram @acquadesenvolver.

Um instante, já estou transferindo você... 💙`;
          await sendMessage(conversationId, ESTIMULACAO_AQUATICA_INFO);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: ESTIMULACAO_AQUATICA_INFO });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Tayna';
          conversa.set(convKey, estado);
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Tayna');
          log({ tipo: 'estimulacao_aquatica_info_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: NATACAO / PISCINA — saudacao inicial canonica.
      // Quando cliente menciona natacao, piscina ou nadar, mando texto fixo com as 2 opcoes
      // (Natacao e Atividade Aquatica Infantil = "Estimulacao Motora Aquatica" rebatizada).
      // Pergunta no final: valores ou agendar aula experimental.
      const NATACAO_GREETING = `Trabalhamos com duas atividades diferentes em nossa piscina (que tem 1,40m de profundidade e água aquecida). Como nossa piscina é pequena e acolhedora, nossas turmas têm até 2 alunos, o que permite um olhar muito próximo para cada criança. 💙

Temos duas opções:
🏊‍♀️ 1. Natação: Sobre a nossa Natação, é importante alinhar que, como nossa piscina é pequena e acolhedora, o ensino é focado na adaptação ao meio líquido, segurança e fundamentos básicos dos nados. Nossa modalidade de Natação possui um perfil específico: o ensino é direcionado para a técnica, coordenação e aprendizado dos estilos em curta distância.

🧸 2. Atividade Aquática Infantil: Um programa lúdico e terapêutico que estimula o desenvolvimento motor, sensorial e cognitivo através do brincar. É excelente para crianças com TDAH, TEA!

Você gostaria de informações sobre valores ou prefere agendar a aula experimental (que é obrigatória) para iniciarmos?`;
      if (/\b(nata[çcs][aã]o|nadar|natar|piscinas?|pscinas?|pisinas?|pissinas?|piscinha|pissinha)\b/i.test(texto) || temPalavraSimilar(texto, 'piscina') || temPalavraSimilar(texto, 'natacao')) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('Trabalhamos com duas atividades diferentes em nossa piscina');
        if (!jaMandou) {
          const mensagemFinal = comApresentacao(estado, 'nossa Natação', NATACAO_GREETING);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'natacao_greeting_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: NATACAO INFO/VALORES — cliente pediu mais informacoes OU respondeu afirmativamente.
      // Gating: ultima msg da Sofia precisa ser o greeting de natacao.
      // Tambem cobre "agendar"/"marcar"/"experimental" para evitar cair no agente generico de agendamento.
      // Manda texto fixo com regras de seguranca + transfere pra Tayna (default cliente novo + servico).
      // Inclui "1" e "2" pra cobrir cliente que seleciona modalidade numerada (Natacao=1, Atividade Aquatica Infantil=2)
      // — gating pelo ultimaFoiGreetingNatacao garante que so dispara apos o greeting com as opcoes numeradas.
      const TEXTO_QUER_INFO_NATACAO =
        /\b(1|2|um|dois|valores?|informa[çc][õo]es?|info|pre[çc]os?|or[çc]amentos?|saber\s*mais|mais\s*infor|pacotes?|agendar|agendo|marcar|marca|aula\s*experimental|experimental)\b/i.test(texto)
        || ehConfirmacaoUsuario(texto)
        || ehRespostaAgendamento(texto);
      if (TEXTO_QUER_INFO_NATACAO) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiGreetingNatacao = ultimaSofia && typeof ultimaSofia.content === 'string'
                                          && ultimaSofia.content.includes('Trabalhamos com duas atividades diferentes em nossa piscina');
        if (ultimaFoiGreetingNatacao) {
          const NATACAO_INFO_RESPOSTA = `Entendido! Como você deseja mais informações, vou te direcionar agora mesmo para um de nossos atendentes humanos que passará todos os valores e detalhes para você.

Ficamos muito felizes com seu interesse em trazer sua criança para se desenvolver conosco! Antes de transferir, confira nossas regras de segurança da piscina:

Aula Experimental: É obrigatória antes da matrícula para avaliarmos a altura da criança em relação ao fundo da piscina (1,40m) e sua adaptação.

Responsável: Um adulto deve permanecer na área da piscina durante toda a aula. Para crianças de 1 a 3 anos, o responsável deve estar dentro da água.

Segurança: Crianças com menos de 1,20m de altura devem usar colete ou braçadeiras (obrigatório).

Higiene: É necessário traje de banho, touca (vendemos no Estúdio Acqua) e ducha completa antes de entrar.

Além das atividades aquáticas, oferecemos Pilates e Musculação Terapêutica. Se quiser saber mais, é só falar! Siga-nos no Instagram @acquadesenvolver.

Um instante, já estou transferindo você... 💙`;
          await sendMessage(conversationId, NATACAO_INFO_RESPOSTA);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: NATACAO_INFO_RESPOSTA });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Tayna';
          conversa.set(convKey, estado);
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Tayna');
          log({ tipo: 'natacao_info_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: MUSCULACAO TERAPEUTICA — saudacao inicial canonica.
      // Quando cliente menciona musculacao (com tolerancia), mando 3 mensagens em sequencia:
      // P1 = explicacao + beneficios
      // P2 = formas de acesso + pergunta
      // P3 = extras (Pilates/Hidro) + redes sociais
      // Divisao em 3 pedida pela Karine pra evitar "Ler mais" no WhatsApp (em 2 partes ainda aparecia).
      const MUSCULACAO_GREETING_P1 = `Temos sim, vou te explicar como funciona. 💙

💪 O que é a Musculação Terapêutica?
Diferente de uma academia convencional, nossa abordagem é focada na saúde e funcionalidade. É um treino de força adaptado, supervisionado e individualizado, realizado por profissionais especializados (fisioterapeutas ou educadores físicos).

Aqui, o objetivo não é apenas estética, mas sim:
* Controle e Alinhamento: Tratar dores crônicas (coluna, joelhos, ombros).
* Segurança Máxima: Turmas reduzidas por profissional.
* Inclusão: Atendemos cadeirantes e pessoas com mobilidade reduzida, focando na independência e fortalecimento específico.
* Longevidade: Prevenção de quedas, fortalecimento ósseo (osteoporose) e benefícios cognitivos comprovados, como proteção da memória.`;
      const MUSCULACAO_GREETING_P2 = `🏥 Formas de Acesso e Planos
Não trabalhamos diretamente com planos de saúde nesta modalidade. No entanto, temos facilidades para você:
1. Parcerias Corporativas: Aceitamos Wellhub (antigo Gympass) e TotalPass.
2. Atendimento Particular: Caso você prefira esta opção, nossa equipe de atendimento especializado entrará em contato para passar todos os detalhes de valores e horários disponíveis.

Me diga uma coisa: Você já utiliza algum desses aplicativos (Wellhub/TotalPass) ou prefere as informações para o atendimento particular? 😊`;
      const MUSCULACAO_GREETING_P3 = `🌟 Além da Musculação...
Sabia que a Acqua é um centro completo de bem-estar? Também oferecemos:
* Pilates
* Hidroginástica

Estamos muito felizes que você escolheu dar esse passo em direção ao seu autocuidado. Investir na sua saúde hoje é garantir mais autonomia amanhã!

📸 Acompanhe nossa rotina e dicas de saúde: @acquadesenvolver
Aguardo sua resposta para seguirmos com seu agendamento!`;
      if (/\bmuscula[çcs][aã]o\b/i.test(texto) || temPalavraSimilar(texto, 'musculacao')) {
        const jaMandou = historicoSofiaContem(estado, [
          'Diferente de uma academia convencional',
          'Formas de Acesso e Planos',
          'Aguardo sua resposta para seguirmos com seu agendamento',
        ]);
        if (!jaMandou) {
          const mensagemP1 = comApresentacao(estado, 'nossa Musculação Terapêutica', MUSCULACAO_GREETING_P1);
          await sendMessage(conversationId, mensagemP1);
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, MUSCULACAO_GREETING_P2);
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, MUSCULACAO_GREETING_P3);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemP1 });
          estado.mensagens.push({ role: 'assistant', content: MUSCULACAO_GREETING_P2 });
          estado.mensagens.push({ role: 'assistant', content: MUSCULACAO_GREETING_P3 });
          conversa.set(convKey, estado);
          log({ tipo: 'musculacao_greeting_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: MUSCULACAO PARCERIA — cliente escolheu opcao 1 (Parcerias Corporativas)
      // mas nao especificou Wellhub vs TotalPass. Sofia pergunta de qual aplicativo se trata.
      // Gating: ultima msg da Sofia precisa ser o greeting de musculacao.
      // Importante: vem ANTES do particular pra capturar "1" sem cair no LLM.
      // Atalhos wellhub_inicial_canonico / totalpass_canonico (mais acima no arquivo) pegam a proxima resposta.
      if (/\b(1|um|parceria|parcerias|corporativ[ao]s?)\b/i.test(texto)) {
        const ultimaFoiGreetingMusculacao = historicoSofiaContem(estado, [
          'Diferente de uma academia convencional',
          'Formas de Acesso e Planos',
          'Aguardo sua resposta para seguirmos com seu agendamento',
        ]);
        if (ultimaFoiGreetingMusculacao) {
          const MUSCULACAO_PARCERIA_PERGUNTA = `Show! 💙 Pra eu te direcionar certinho, você utiliza qual aplicativo: *Wellhub* (antigo Gympass) ou *TotalPass*?`;
          await sendMessage(conversationId, MUSCULACAO_PARCERIA_PERGUNTA);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: MUSCULACAO_PARCERIA_PERGUNTA });
          conversa.set(convKey, estado);
          log({ tipo: 'musculacao_parceria_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: MUSCULACAO PARTICULAR/VALORES — cliente escolheu modalidade Particular
      // ou perguntou valores/pacotes. Ambos usam a mesma mensagem do atendimento particular.
      // Gating: ultima msg da Sofia precisa ser o greeting de musculacao.
      // Aceita "particular", "2" ou "dois" (greeting numera "2. Atendimento Particular") e pedidos de valores.
      // Manda texto fixo com horarios + bioimpedancia + transfere pra Recepcao.
      if (/\b(particular(es)?|2|dois|valor(es)?|pre[çc]o(s)?|quanto|custa|or[çc]amento|pacote(s)?)\b/i.test(texto)) {
        const ultimaFoiGreetingMusculacao = historicoSofiaContem(estado, [
          'Diferente de uma academia convencional',
          'Formas de Acesso e Planos',
          'Aguardo sua resposta para seguirmos com seu agendamento',
        ]);
        if (ultimaFoiGreetingMusculacao) {
          const MUSCULACAO_PARTICULAR_MSG1 = `Excelente escolha! Investir na sua saúde é o melhor caminho. 🌟

Como você optou pelo atendimento particular, vou te encaminhar agora mesmo para a nossa Recepção.

Lá, a equipe vai verificar os melhores horários disponíveis para você e tirar todas as suas dúvidas sobre valores e pacotes. Um momento, por favor...`;
          const MUSCULACAO_PARTICULAR_MSG2 = `Enquanto nossa equipe de recepção se prepara para te atender, deixe-me te contar por que a Acqua Desenvolver é referência em reabilitação e bem-estar.

Para sua maior comodidade, temos um horário de funcionamento bem amplo:
* Segunda a Sexta: das 07h às 21h.
* Sábados: das 07h às 13h.

O nosso grande diferencial: Todo aluno da Musculação Terapêutica inicia sua jornada com uma Bioimpedância realizada por nossa nutricionista. Mas por que isso é tão importante?

- Individualização Real: Identificamos exatamente sua massa magra, gordura visceral e hidratação. O treino é montado sobre dados reais do seu corpo.
* Segurança Total: Sabemos o momento exato de progredir a carga. Isso evita lesões e garante que você não estagne nos resultados.
* Acompanhamento de Evolução: Você verá o ganho de massa muscular traduzido em números, o que é fundamental para motivar a reabilitação, especialmente em casos de dores crônicas, pós-operatórios ou para nossos alunos cadeirantes.
* Saúde Silenciosa: Detectamos sinais de inflamação ou perda muscular precoce, permitindo que o fisioterapeuta ajuste o exercício para proteger suas articulações e ossos.

É muito mais que musculação; é um monitoramento completo da sua saúde!

Acesse e nos siga na nossa rede social @acquadesenvolver

Um instante, nossa recepção já vai falar com você para agendar sua avaliação inicial e explicar os valores do atendimento particular. 💙`;
          await sendMessage(conversationId, MUSCULACAO_PARTICULAR_MSG1);
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, MUSCULACAO_PARTICULAR_MSG2);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: MUSCULACAO_PARTICULAR_MSG1 });
          estado.mensagens.push({ role: 'assistant', content: MUSCULACAO_PARTICULAR_MSG2 });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Recepção';
          conversa.set(convKey, estado);
          await assignTeam(conversationId, 'Recepção');
          log({ tipo: 'musculacao_particular_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: HIDROTERAPIA — saudacao inicial canonica.
      // Quando cliente menciona hidroterapia (com fuzzy), mando texto fixo explicando o servico
      // (terapeutico, piscina aquecida) + pergunta novo/cliente + particular/plano.
      const HIDROTERAPIA_GREETING = `Que bom que buscou informações sobre a hidroterapia. Antes de passarmos aos detalhes, você já é nosso cliente ou está nos conhecendo agora?

A Hidroterapia é uma modalidade terapêutica individualizada em nossa piscina aquecida. Diferente da hidroginástica, aqui o foco é totalmente terapêutico e reabilitador, com acompanhamento direto de um profissional especializado para tratar dores, lesões ou auxiliar na mobilidade.

Sobre o acesso: Esta modalidade está disponível apenas via particular ou convênio médico (não atendemos via Wellhub/Total Pass).

Você prefere consultar os valores para particular ou verificar a cobertura do seu plano de saúde?`;
      if ((/\bhidroterapia\b/i.test(texto) || temPalavraSimilar(texto, 'hidroterapia'))
          && !/\bhidrogin/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const jaMandou = ultimaSofia && typeof ultimaSofia.content === 'string'
                         && ultimaSofia.content.includes('A Hidroterapia é uma modalidade terapêutica individualizada');
        if (!jaMandou) {
          const mensagemFinal = comApresentacao(estado, 'nossa Hidroterapia', HIDROTERAPIA_GREETING);
          await sendMessage(conversationId, mensagemFinal);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: mensagemFinal });
          conversa.set(convKey, estado);
          log({ tipo: 'hidroterapia_greeting_canonico', conversationId, texto });
          return;
        }
      }

      // Texto fixo das "regrinhas" — reusado nas branches particular E plano.
      const HIDROTERAPIA_REGRINHAS = `Enquanto nossa equipe te chama, vou passando algumas regrinhas importantes da nossa Hidroterapia. Assim, você já fica por dentro de tudo!

🏊‍♀️ Vestimenta: É obrigatório o uso de touca de natação (para higiene da água e proteção capilar) e traje de banho confortável (maiô, sunquíni ou sunga). Não esqueça de levar sua toalha.

🩺 Avaliação e Laudo: Lembre-se de ter em mãos seu encaminhamento médico. Ele é fundamental para que o profissional responsável direcione o tratamento à sua necessidade específica.

👥 Acompanhamento: Por questões de segurança, pessoas com mobilidade reduzida e menores de idade precisam estar acompanhadas durante todo o tempo na clínica. O profissional avaliará se haverá a necessidade de o acompanhante entrar na piscina para auxiliar durante a sessão.

🚿 Higiene: Para manter a qualidade da água, é necessário realizar uma ducha completa antes de entrar na piscina.

🩴 Segurança: Utilize chinelos de borracha antiderrapantes em toda a área de circulação para evitar quedas. 💙`;

      // Atalho deterministico: HIDROTERAPIA PARTICULAR/VALORES/REEMBOLSO — cliente escolheu particular,
      // perguntou valores/pacotes ou pediu reembolso.
      // Gating: ultima msg da Sofia precisa ser o greeting de hidroterapia.
      // Manda 4 mensagens em ordem: transferencia, rodape, regrinhas parte 1, regrinhas parte 2.
      if (/\b(particular(es)?|valor(es)?|pre[çc]o(s)?|quanto|custa|or[çc]amento|pacote(s)?|reembols?o|reembolço|nota\s*fiscal)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiHidroterapia = ultimaSofia && typeof ultimaSofia.content === 'string'
                                       && ultimaSofia.content.includes('A Hidroterapia é uma modalidade terapêutica individualizada');
        if (ultimaFoiHidroterapia) {
          const HIDROTERAPIA_PARTICULAR_MSG1 = `Perfeito! No atendimento particular, temos pacotes que se encaixam na sua necessidade e emitimos a nota fiscal detalhada para que você solicite o reembolso junto ao seu plano de saúde, caso ele ofereça essa opção.

Vou te encaminhar agora para um de nossos atendentes que passará os valores e horários disponíveis.

Enquanto isso, convido você a nos acompanhar no Instagram @acquadesenvolver para conhecer nossa estrutura e acompanhar nosso dia a dia!

Um instante, já estamos te chamando...`;
          const HIDROTERAPIA_REGRINHAS_P1 = `Enquanto nossa equipe te chama, vou passando algumas regrinhas importantes da nossa Hidroterapia. Assim, você já fica por dentro de tudo!

🏊‍♀️ Vestimenta: É obrigatório o uso de touca de natação (para higiene da água e proteção capilar) e traje de banho confortável (maiô, sunquíni ou sunga). Não esqueça de levar sua toalha.

🩺 Avaliação e Laudo: Lembre-se de ter em mãos seu encaminhamento médico. Ele é fundamental para que o profissional responsável direcione o tratamento à sua necessidade específica.`;
          const HIDROTERAPIA_REGRINHAS_P2 = `👥 Acompanhamento: Por questões de segurança, pessoas com mobilidade reduzida e menores de idade precisam estar acompanhadas durante todo o tempo na clínica. O profissional avaliará se haverá a necessidade de o acompanhante entrar na piscina para auxiliar durante a sessão.

🚿 Higiene: Para manter a qualidade da água, é necessário realizar uma ducha completa antes de entrar na piscina.

🩴 Segurança: Utilize chinelos de borracha antiderrapantes em toda a área de circulação para evitar quedas. 💙`;
          await sendMessage(conversationId, HIDROTERAPIA_PARTICULAR_MSG1);
          log({ tipo: 'hidroterapia_particular_parte_enviada', conversationId, parte: 1 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, RODAPE_TRANSFERENCIA);
          log({ tipo: 'hidroterapia_particular_parte_enviada', conversationId, parte: 2 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, HIDROTERAPIA_REGRINHAS_P1);
          log({ tipo: 'hidroterapia_particular_parte_enviada', conversationId, parte: 3 });
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, HIDROTERAPIA_REGRINHAS_P2);
          log({ tipo: 'hidroterapia_particular_parte_enviada', conversationId, parte: 4 });
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: HIDROTERAPIA_PARTICULAR_MSG1 });
          estado.mensagens.push({ role: 'assistant', content: RODAPE_TRANSFERENCIA });
          estado.mensagens.push({ role: 'assistant', content: HIDROTERAPIA_REGRINHAS_P1 });
          estado.mensagens.push({ role: 'assistant', content: HIDROTERAPIA_REGRINHAS_P2 });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Tayna';
          conversa.set(convKey, estado);
          await assignTeam(conversationId, 'Tayna');
          log({ tipo: 'hidroterapia_particular_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico: HIDROTERAPIA PLANO/CONVENIO — cliente quer verificar cobertura.
      // Gating: ultima msg da Sofia precisa ser o greeting de hidroterapia.
      // Manda 2 mensagens (transferencia adaptada + regrinhas) + transfere pra Tayna.
      if (/\b(planos?|conv[êe]nios?|convenios?|cobertura|seguro\s*sa[uú]de)\b/i.test(texto)) {
        const ultimaSofia = [...estado.mensagens].reverse().find(m => m.role === 'assistant');
        const ultimaFoiHidroterapia = ultimaSofia && typeof ultimaSofia.content === 'string'
                                       && ultimaSofia.content.includes('A Hidroterapia é uma modalidade terapêutica individualizada');
        if (ultimaFoiHidroterapia) {
          const HIDROTERAPIA_PLANO_MSG1 = `Ótimo! Vou te encaminhar agora para um de nossos atendentes que verificará a cobertura do seu plano e os horários disponíveis.

Enquanto isso, convido você a nos acompanhar no Instagram @acquadesenvolver para conhecer nossa estrutura e acompanhar nosso dia a dia!

Um instante, já estamos te chamando...`;
          await sendMessage(conversationId, HIDROTERAPIA_PLANO_MSG1);
          await sleep(INTERVALO_MENSAGENS_MS);
          await sendMessage(conversationId, HIDROTERAPIA_REGRINHAS);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: HIDROTERAPIA_PLANO_MSG1 });
          estado.mensagens.push({ role: 'assistant', content: HIDROTERAPIA_REGRINHAS });
          estado.pausado = true;
          estado.aguardandoAtendente = true;
          estado.contadorAvisoEspera = 0;
          estado.equipePendente = 'Tayna';
          conversa.set(convKey, estado);
          await enviarRodapeTransferencia(conversationId, estado);
          await assignTeam(conversationId, 'Tayna');
          log({ tipo: 'hidroterapia_plano_canonico', conversationId, texto });
          return;
        }
      }

      // Atalho deterministico global: agradecimento claro nao e pedido de transferencia.
      // Fica antes da IA generica para evitar que "obrigado"/"obrido"/"valeu" vire handoff.
      if (ehAgradecimentoClaro(texto)) {
        await sendMessage(conversationId, MSG_AGRADECIMENTO_SEM_TRANSFERENCIA);
        estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
        estado.mensagens.push({ role: 'assistant', content: MSG_AGRADECIMENTO_SEM_TRANSFERENCIA });
        conversa.set(convKey, estado);
        log({ tipo: 'agradecimento_sem_transferencia', conversationId, texto });
        return;
      }

      // Fallback deterministico contextual: mensagem curta escapou dos atalhos do servico.
      // Evita a resposta generica "nao entendi" quando ha contexto claro na conversa.
      if (ehIntencaoCurtaContextual(texto)) {
        const servicoRecente = detectarServicoRecente(estado);
        if (servicoRecente) {
          const FALLBACK_CONTEXTUAL = `Entendi que você está falando sobre ${servicoRecente}. 💙

Para eu te orientar certinho, você quer saber sobre valores, agendamento, plano de saúde/parceria ou atendimento particular?`;
          await sendMessage(conversationId, FALLBACK_CONTEXTUAL);
          estado.mensagens.push({ role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` });
          estado.mensagens.push({ role: 'assistant', content: FALLBACK_CONTEXTUAL });
          conversa.set(convKey, estado);
          log({ tipo: 'fallback_contextual_servico', conversationId, texto, servico: servicoRecente });
          return;
        }
      }

      const historico = [
        ...estado.mensagens,
        { role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` },
      ];

      log({ tipo: 'in', conversationId, phoneNumber, texto });
      const { texto: resposta, mensagens, transferir, resumoTransferencia } = await ai.processar(historico);
      let respostaPublica = resposta ? resposta.trim() : '';
      let mensagensParaEstado = mensagens;

      if (respostaPublica && respostaPareceResumoInterno(respostaPublica)) {
        const respostaBloqueada = respostaPublica;
        respostaPublica = transferir
          ? mensagemTransferenciaSegura(transferir)
          : 'Perfeito, entendi. Posso te direcionar para a nossa equipe pra te ajudar com isso? 💙';
        mensagensParaEstado = [...historico, { role: 'assistant', content: respostaPublica }];
        log({ tipo: 'resposta_interna_bloqueada', conversationId, transferir: transferir || null, resposta: respostaBloqueada });
      }

      if (respostaPublica) {
        await sendMessage(conversationId, respostaPublica);
        log({ tipo: 'out', conversationId, resposta: respostaPublica });
      }

      if (transferir) {
        const novoEstado = { ...estado, mensagens: mensagensParaEstado, pausado: true, aguardandoAtendente: true, contadorAvisoEspera: 0, equipePendente: transferir };
        conversa.set(convKey, novoEstado);
        if (resumoTransferencia) {
          try {
            const nota = `📋 *Resumo do atendimento (gerado pela Sofia)*\n\n${resumoTransferencia}\n\n*Equipe destino:* ${transferir}`;
            await postPrivateNote(conversationId, nota);
            log({ tipo: 'nota_privada', conversationId });
          } catch (err) {
            log({ tipo: 'nota_erro', conversationId, erro: err.message });
          }
        }
        await enviarRodapeTransferencia(conversationId, novoEstado);
        conversa.set(convKey, novoEstado);
        await assignTeam(conversationId, transferir);
        log({ tipo: 'transferencia', conversationId, equipe: transferir });
      } else {
        conversa.set(convKey, { ...estado, mensagens: mensagensParaEstado, pausado: false });
      }
    });
  } catch (err) {
    log({ tipo: 'erro', erro: err.message, stack: err.stack });
  }
});

setInterval(async () => {
  const agora = Date.now();
  for (const [convKey, estado] of conversa.entries()) {
    if (estado.pausado) continue;
    if (!estado.ultimaMsgCliente) continue;

    const inativo = agora - estado.ultimaMsgCliente;
    const conversationId = Number(convKey);

    try {
      if (inativo >= INATIVIDADE_FECHA_MS && estado.avisoEnviado) {
        await resolverConversa(conversationId);
        conversa.reset(convKey);
        log({ tipo: 'inatividade_fechado', conversationId });
      } else if (inativo >= INATIVIDADE_AVISO_MS && !estado.avisoEnviado) {
        await sendMessage(conversationId, MSG_AVISO_INATIVIDADE);
        estado.avisoEnviado = true;
        conversa.set(convKey, estado);
        log({ tipo: 'inatividade_aviso', conversationId });
      }
    } catch (err) {
      log({ tipo: 'inatividade_erro', conversationId, erro: err.message });
    }
  }
}, 30 * 1000);

const PORT = process.env.PORT || 3100;
app.listen(PORT, () => log({ tipo: 'startup', port: PORT, mode: 'chatwoot', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' }));
