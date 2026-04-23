import 'dotenv/config';
import express from 'express';
import * as ai from './ai.js';
import * as conversa from './conversation.js';
import { sendMessage, handoff, assignTeam, downloadAttachment } from './chatwoot.js';
import { transcreverBase64 } from './transcribe.js';
import { registrarNovoLead } from './twenty.js';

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
        conversa.pausar(String(convId));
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
        log({ tipo: 'ignorado', motivo: 'pausado', conversationId });
        return;
      }

      if (ehMensagemHumano(texto)) {
        conversa.pausar(convKey);
        await sendMessage(conversationId, 'Vou avisar a recepcao, em breve alguem fala com voce.');
        await handoff(conversationId);
        log({ tipo: 'handoff', conversationId, texto });
        return;
      }

      if (estado.mensagens.length === 0 && phoneNumber) {
        const nome = body.sender?.name || '';
        registrarNovoLead(nome, phoneNumber)
          .then(r => r && log({ tipo: 'crm_lead', conversationId, pessoaId: r.pessoa?.id, oportunidadeId: r.oportunidade?.id }))
          .catch(err => log({ tipo: 'crm_erro', conversationId, erro: err.message }));
      }

      const historico = [
        ...estado.mensagens,
        { role: 'user', content: `[Telefone do remetente: ${phoneNumber}] ${texto}` },
      ];

      log({ tipo: 'in', conversationId, phoneNumber, texto });
      const { texto: resposta, mensagens, transferir } = await ai.processar(historico);

      if (resposta) {
        await sendMessage(conversationId, resposta.trim());
        log({ tipo: 'out', conversationId, resposta });
      }

      if (transferir) {
        conversa.pausar(convKey);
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

const PORT = process.env.PORT || 3100;
app.listen(PORT, () => log({ tipo: 'startup', port: PORT, mode: 'chatwoot', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' }));
