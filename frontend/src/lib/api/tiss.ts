import api from "./client";
import type { GuiaTISS, LoteTISS, FaturamentoPlano, ImportarRetornoRequest } from "../types/tiss";

export const tissApi = {
  guiasPendentes: () =>
    api.get<GuiaTISS[]>("/tiss/guias/pendentes").then((r) => r.data),

  gerarLote: (planoId: number, competencia: string) =>
    api.post<LoteTISS>("/tiss/lotes/gerar", null, { params: { planoId, competencia } }).then((r) => r.data),

  lotesPorPlano: (planoId: number) =>
    api.get<LoteTISS[]>(`/tiss/lotes/plano/${planoId}`).then((r) => r.data),

  downloadXml: (loteId: number) =>
    api.get<string>(`/tiss/lotes/${loteId}/xml`, { responseType: "text" as never }).then((r) => r.data),

  faturamentosPorPlano: (planoId: number) =>
    api.get<FaturamentoPlano[]>(`/tiss/faturamentos/plano/${planoId}`).then((r) => r.data),

  importarRetorno: (id: number, data: ImportarRetornoRequest) =>
    api.put<FaturamentoPlano>(`/tiss/faturamentos/${id}/retorno`, data).then((r) => r.data),
};
