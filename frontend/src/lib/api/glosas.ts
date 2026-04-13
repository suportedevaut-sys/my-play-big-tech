import api from "./client";
import type { Glosa, GlosaDashboard } from "../types/glosa";

export const glosasApi = {
  listar: (status?: string) =>
    api.get<Glosa[]>("/glosas", { params: status ? { status } : {} }).then((r) => r.data),

  dashboard: () =>
    api.get<GlosaDashboard>("/glosas/dashboard").then((r) => r.data),

  contestar: (id: number, justificativa: string) =>
    api.put<Glosa>(`/glosas/${id}/contestar`, { justificativa }).then((r) => r.data),

  aceitar: (id: number) =>
    api.put<Glosa>(`/glosas/${id}/aceitar`).then((r) => r.data),

  reverter: (id: number) =>
    api.put<Glosa>(`/glosas/${id}/reverter`).then((r) => r.data),
};
