import api from "./client";
import type { Alerta } from "../types/alerta";

export const alertasApi = {
  listar: (apenasNaoLidas = false) =>
    api.get<Alerta[]>("/alertas", { params: { apenasNaoLidas } }).then((r) => r.data),

  contagem: () =>
    api.get<{ naoLidas: number }>("/alertas/contagem").then((r) => r.data),

  marcarLida: (id: number) =>
    api.put<Alerta>(`/alertas/${id}/lida`).then((r) => r.data),

  marcarTodasLidas: () =>
    api.put("/alertas/lidas").then((r) => r.data),
};
