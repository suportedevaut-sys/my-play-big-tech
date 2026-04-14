import api from "./client";
import type { Colaborador, ColaboradorRequest, HistoricoSalarial } from "../types/colaborador";

export const rhApi = {
  listar: (apenasAtivos = true) =>
    api.get<Colaborador[]>("/rh/colaboradores", { params: { apenasAtivos } }).then((r) => r.data),

  buscar: (id: number) =>
    api.get<Colaborador>(`/rh/colaboradores/${id}`).then((r) => r.data),

  admitir: (data: ColaboradorRequest) =>
    api.post<Colaborador>("/rh/colaboradores", data).then((r) => r.data),

  atualizar: (id: number, data: Partial<ColaboradorRequest>) =>
    api.put<Colaborador>(`/rh/colaboradores/${id}`, data).then((r) => r.data),

  demitir: (id: number, dataDemissao?: string) =>
    api.put<Colaborador>(`/rh/colaboradores/${id}/demitir`, { dataDemissao }).then((r) => r.data),

  reativar: (id: number) =>
    api.put<Colaborador>(`/rh/colaboradores/${id}/reativar`).then((r) => r.data),

  historicoSalarial: (id: number) =>
    api.get<HistoricoSalarial[]>(`/rh/colaboradores/${id}/historico-salarial`).then((r) => r.data),
};
