import api from "./client";
import type { PlanoSaude, PlanoSaudeRequest, Procedimento, ProcedimentoRequest } from "../types/plano";

export const planosApi = {
  listar: () =>
    api.get<PlanoSaude[]>("/planos").then((r) => r.data),

  buscar: (id: number) =>
    api.get<PlanoSaude>(`/planos/${id}`).then((r) => r.data),

  criar: (data: PlanoSaudeRequest) =>
    api.post<PlanoSaude>("/planos", data).then((r) => r.data),

  atualizar: (id: number, data: PlanoSaudeRequest) =>
    api.put<PlanoSaude>(`/planos/${id}`, data).then((r) => r.data),

  listarProcedimentos: (planoId: number) =>
    api.get<Procedimento[]>(`/planos/${planoId}/procedimentos`).then((r) => r.data),

  criarProcedimento: (data: ProcedimentoRequest) =>
    api.post<Procedimento>("/planos/procedimentos", data).then((r) => r.data),
};
