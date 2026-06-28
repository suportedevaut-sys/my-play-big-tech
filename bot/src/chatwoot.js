import axios from 'axios';

const client = axios.create({
  baseURL: process.env.CHATWOOT_URL,
  headers: { api_access_token: process.env.CHATWOOT_TOKEN },
  timeout: 15000,
});

const accountId = process.env.CHATWOOT_ACCOUNT_ID;

export async function sendMessage(conversationId, content) {
  const { data } = await client.post(
    `/api/v1/accounts/${accountId}/conversations/${conversationId}/messages`,
    { content, message_type: 'outgoing' }
  );
  return data;
}

export async function postPrivateNote(conversationId, content) {
  const { data } = await client.post(
    `/api/v1/accounts/${accountId}/conversations/${conversationId}/messages`,
    { content, message_type: 'outgoing', private: true }
  );
  return data;
}

export async function handoff(conversationId) {
  await client.post(
    `/api/v1/accounts/${accountId}/conversations/${conversationId}/toggle_status`,
    { status: 'open' }
  );
}

export async function resolverConversa(conversationId) {
  await client.post(
    `/api/v1/accounts/${accountId}/conversations/${conversationId}/toggle_status`,
    { status: 'resolved' }
  );
}

export async function unassignTeam(conversationId) {
  try {
    await client.post(
      `/api/v1/accounts/${accountId}/conversations/${conversationId}/assignments`,
      { team_id: null }
    );
  } catch (e) {
    // ignora erro se ja estava sem time
  }
}

export async function assignTeam(conversationId, teamName) {
  const { data: teams } = await client.get(
    `/api/v1/accounts/${accountId}/teams`
  );
  const team = teams.find(t => t.name.toLowerCase() === teamName.toLowerCase());
  if (!team) {
    console.log(JSON.stringify({
      ts: new Date().toISOString(),
      tipo: 'assign_team_falha',
      conversationId,
      teamName,
      timesDisponiveis: teams.map(t => t.name),
    }));
    return;
  }
  await client.post(
    `/api/v1/accounts/${accountId}/conversations/${conversationId}/assignments`,
    { team_id: team.id }
  );
  await handoff(conversationId);
}

export async function downloadAttachment(url) {
  const { data } = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 30000,
  });
  return Buffer.from(data).toString('base64');
}
