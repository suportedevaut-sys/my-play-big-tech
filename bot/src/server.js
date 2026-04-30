import 'dotenv/config';
import express from 'express';
import * as ai from './ai.js';
import * as conversa from './conversation.js';
import { sendMessage, handoff, assignTeam, unassignTeam, downloadAttachment, resolverConversa, postPrivateNote } from './chatwoot.js';
import { transcreverBase64 } from './transcribe.js';
import { registrarNovoLead } from './twenty.js';

const INATIVIDADE_AVISO_MS = Number(process.env.INATIVIDADE_AVISO_MS || 2 * 60 * 1000);
const INATIVIDADE_FECHA_MS = Number(process.env.INATIVIDADE_FECHA_MS || 3 * 60 * 1000);
const MSG_AVISO_INATIVIDADE = 'Notei que você ficou um tempinho sem responder. Vou encerrar nosso atendimento por aqui — se precisar, é só me chamar de novo que eu atendo na hora 💙';
const MSG_AGUARDANDO_ATENDENTE = 'Já recebi sua mensagem 💙 Por favor, aguarde só um instante que a recepção vai te atender em seguida.';

function msgAguardando(equipe) {
  const nomes = {
    "Tayna": "a Tayna",
    "Mara Nexus": "a Mara",
    "Recepção": "a recepção",
    "Atendimento": "o atendimento",
  };
  const quem = nomes[equipe] || "nossa equipe";
  return "Já recebi sua mensagem 💙 Por favor, aguarde só um instante que " + quem + " vai te atender em seguida.";
}
const MAX_AVISOS_ESPERA = 3;

const app = express();
app.use(express.json({ limit: '2mb' }));

const PALAVRAS_HUMANO = ['atendente', 'humano', 'pessoa', 'recepcao', 'recepcionista', 'falar com alguem'];
const INBOX_ID = Number(process.env.CHATWOOT_INBOX_ID || '0');
const SOFIA_USER_ID = Number(process.env.CHATWOOT_SOFIA_USER_ID || '0');

function log(obj) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), ...obj }));
}

function ehMensagemHumano(texto) {
  const t = texto.toLowerCase();
  return PALAVRAS_HUMANO.some(p => t.includes(p));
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

      if (ehMensagemHumano(texto)) {
        const e = conversa.get(convKey);
        // Determina equipe pelo historico (novo → Tayna, existente → Recepção)
        const txtConv = (e.mensagens || []).map(m => typeof m.content === 'string' ? m.content : '').join(' ').toLowerCase();
        const ehExistente = /\b(já sou cliente|sou cliente|ja sou cliente|já vim|ja vim|já faço|ja faco)\b/.test(txtConv);
        const equipeHumano = ehExistente ? 'Recepção' : 'Tayna';
        e.pausado = true;
        e.aguardandoAtendente = true;
        e.contadorAvisoEspera = 0;
        e.equipePendente = equipeHumano;
        conversa.set(convKey, e);
        const msgHumano = ehExistente
          ? 'Vou avisar a recepção, em breve alguém fala com você.'
          : 'Vou te encaminhar para a Tayna, em breve ela fala com você.';
        await sendMessage(conversationId, msgHumano);
        await handoff(conversationId);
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

      const historico = [
        ...estado.mensagens,
        { role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` },
      ];

      log({ tipo: 'in', conversationId, phoneNumber, texto });
      const { texto: resposta, mensagens, transferir, resumoTransferencia } = await ai.processar(historico);

      if (resposta) {
        await sendMessage(conversationId, resposta.trim());
        log({ tipo: 'out', conversationId, resposta });
      }

      if (transferir) {
        const novoEstado = { ...estado, mensagens, pausado: true, aguardandoAtendente: true, contadorAvisoEspera: 0, equipePendente: transferir };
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
        await assignTeam(conversationId, transferir);
        log({ tipo: 'transferencia', conversationId, equipe: transferir });
      } else {
        conversa.set(convKey, { ...estado, mensagens, pausado: false });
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
