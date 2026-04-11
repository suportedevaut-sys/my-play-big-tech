import api from "./client";
import type { Terapeuta, TerapeutaRequest } from "../types/terapeuta";

export const terapeutasApi = {
  listar: () =>
    api.get<Terapeuta[]>("/terapeutas").then((r) => r.data),

  buscar: (id: number) =>
    api.get<Terapeuta>(`/terapeutas/${id}`).then((r) => r.data),

  criar: (data: TerapeutaRequest) =>
    api.post<Terapeuta>("/terapeutas", data).then((r) => r.data),

  atualizar: (id: number, data: TerapeutaRequest) =>
    api.put<Terapeuta>(`/terapeutas/${id}`, data).then((r) => r.data),
};
