import api from "./client";
import type { Atendimento, AtendimentoRequest, PagamentoParticularRequest } from "../types/atendimento";

export const atendimentosApi = {
  listar: () =>
    api.get<Atendimento[]>("/atendimentos").then((r) => r.data),

  buscar: (id: number) =>
    api.get<Atendimento>(`/atendimentos/${id}`).then((r) => r.data),

  agendaHoje: () =>
    api.get<Atendimento[]>("/atendimentos/hoje").then((r) => r.data),

  agendaDia: (data: string) =>
    api.get<Atendimento[]>("/atendimentos/agenda", { params: { data } }).then((r) => r.data),

  resumoMes: (mes: number, ano: number) =>
    api.get<{ data: string; total: number }[]>("/atendimentos/agenda/resumo", { params: { mes, ano } }).then((r) => r.data),

  criar: (data: AtendimentoRequest) =>
    api.post<Atendimento>("/atendimentos", data).then((r) => r.data),

  confirmar: (id: number) =>
    api.put<Atendimento>(`/atendimentos/${id}/confirmar`).then((r) => r.data),

  realizar: (id: number) =>
    api.put<Atendimento>(`/atendimentos/${id}/realizar`).then((r) => r.data),

  cobrarParticular: (id: number, data: PagamentoParticularRequest) =>
    api.put<Atendimento>(`/atendimentos/${id}/pagar`, data).then((r) => r.data),
};
