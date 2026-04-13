export interface Glosa {
  id: number;
  guiaId: number;
  numeroGuia: string;
  pacienteNome: string;
  planoNome: string;
  procedimentoDescricao: string;
  codigoGlosa: string;
  motivo: string;
  valorGlosado: number;
  status: "PENDENTE" | "CONTESTADA" | "ACEITA" | "REVERTIDA";
  justificativaContestacao: string | null;
  dataContestacao: string | null;
  dataResolucao: string | null;
  createdAt: string;
}

export interface GlosaDashboard {
  totalPendentes: number;
  totalContestadas: number;
  totalAceitas: number;
  totalRevertidas: number;
  valorPendente: number;
  valorRecuperado: number;
}
