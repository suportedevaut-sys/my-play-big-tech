import api from "./client";
import type { Prontuario, ProntuarioModelo, Evolucao } from "../types/prontuario";

export const prontuariosApi = {
  // Modelos
  listarModelos: () =>
    api.get<ProntuarioModelo[]>("/prontuarios/modelos").then((r) => r.data),

  buscarModeloPorEspecialidade: (especialidadeId: number) =>
    api.get<ProntuarioModelo>(`/prontuarios/modelos/especialidade/${especialidadeId}`).then((r) => r.data),

  // Prontuarios
  listarPorPaciente: (pacienteId: number) =>
    api.get<Prontuario[]>(`/prontuarios/paciente/${pacienteId}`).then((r) => r.data),

  listarPorTerapeuta: (terapeutaId: number) =>
    api.get<Prontuario[]>(`/prontuarios/terapeuta/${terapeutaId}`).then((r) => r.data),

  buscarPorId: (id: number) =>
    api.get<Prontuario>(`/prontuarios/${id}`).then((r) => r.data),

  abrir: (data: { pacienteId: number; terapeutaId: number; especialidadeId: number; avaliacaoInicial?: string }) =>
    api.post<Prontuario>("/prontuarios", data).then((r) => r.data),

  fechar: (id: number, status: "ALTA" | "ENCERRADO") =>
    api.put<Prontuario>(`/prontuarios/${id}/fechar?status=${status}`).then((r) => r.data),

  // Evolucoes
  listarEvolucoes: (prontuarioId: number) =>
    api.get<Evolucao[]>(`/prontuarios/${prontuarioId}/evolucoes`).then((r) => r.data),

  registrarEvolucao: (prontuarioId: number, data: { descricao?: string; dadosEspecificos?: string; atendimentoId?: number }) =>
    api.post<Evolucao>(`/prontuarios/${prontuarioId}/evolucoes`, data).then((r) => r.data),
};
