import api from "./client";

function downloadBlob(data: ArrayBuffer, filename: string, type: string) {
  const blob = new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const relatoriosApi = {
  financeiro: (inicio: string, fim: string) =>
    api.get("/relatorios/financeiro", { params: { inicio, fim } }).then((r) => r.data),

  terapeutas: (inicio: string, fim: string) =>
    api.get("/relatorios/terapeutas", { params: { inicio, fim } }).then((r) => r.data),

  planos: (inicio: string, fim: string) =>
    api.get("/relatorios/planos", { params: { inicio, fim } }).then((r) => r.data),

  inadimplentes: () =>
    api.get("/relatorios/inadimplentes").then((r) => r.data),

  downloadPdf: (tipo: string, inicio?: string, fim?: string) => {
    const params: Record<string, string> = { formato: "pdf" };
    if (inicio) params.inicio = inicio;
    if (fim) params.fim = fim;
    return api.get(`/relatorios/${tipo}`, { params, responseType: "arraybuffer" })
      .then((r) => downloadBlob(r.data, `relatorio-${tipo}.pdf`, "application/pdf"));
  },

  downloadExcel: (tipo: string, inicio?: string, fim?: string) => {
    const params: Record<string, string> = { formato: "xlsx" };
    if (inicio) params.inicio = inicio;
    if (fim) params.fim = fim;
    return api.get(`/relatorios/${tipo}`, { params, responseType: "arraybuffer" })
      .then((r) => downloadBlob(r.data, `relatorio-${tipo}.xlsx`,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
  },
};
