import axios from 'axios';

const client = axios.create({
  baseURL: process.env.ERP_URL,
  headers: { 'X-Bot-Key': process.env.ERP_BOT_KEY },
  timeout: 15000,
});

export async function buscarPacientePorTelefone(telefone) {
  const { data } = await client.get(`/api/pacientes/por-telefone/${encodeURIComponent(telefone)}`);
  return data;
}

export async function listarTerapeutas() {
  const { data } = await client.get('/api/terapeutas');
  return data;
}

export async function consultarDisponibilidade(terapeutaId, data) {
  const { data: slots } = await client.get('/api/atendimentos/disponibilidade', {
    params: { terapeutaId, data },
  });
  return slots;
}

export async function listarFuturosDoPaciente(pacienteId) {
  const { data } = await client.get(`/api/atendimentos/paciente/${pacienteId}/futuros`);
  return data;
}

export async function marcarAtendimento({ pacienteId, terapeutaId, dataHora, observacoes }) {
  const { data } = await client.post('/api/atendimentos', {
    pacienteId,
    terapeutaId,
    dataHora,
    observacoes,
  });
  return data;
}

export async function cancelarAtendimento(id) {
  const { data } = await client.put(`/api/atendimentos/${id}/cancelar`);
  return data;
}
