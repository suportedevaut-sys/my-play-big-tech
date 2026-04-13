export interface GuiaTISS {
  id: number;
  numeroGuia: string;
  tipoGuia: "CONSULTA" | "SP_SADT";
  atendimentoId: number;
  pacienteNome: string;
  terapeutaNome: string;
  pacientePlanoId: number;
  planoNome: string;
  numeroCarteirinha: string;
  procedimentoId: number;
  procedimentoDescricao: string;
  procedimentoCodigo: string;
  valorInformado: number;
  valorPago: number | null;
  valorGlosado: number | null;
  numeroAutorizacao: string | null;
  loteId: number | null;
  status: "PENDENTE" | "ENVIADA" | "PAGA" | "GLOSADA_TOTAL" | "GLOSADA_PARCIAL";
  createdAt: string;
}

export interface LoteTISS {
  id: number;
  planoId: number;
  planoNome: string;
  competencia: string;
  numeroLote: string;
  status: "ABERTO" | "ENVIADO" | "PROCESSADO";
  dataEnvio: string | null;
  totalGuias: number;
  createdAt: string;
}

export interface FaturamentoPlano {
  id: number;
  planoId: number;
  planoNome: string;
  competencia: string;
  totalFaturado: number;
  totalPago: number | null;
  totalGlosado: number | null;
  dataEnvio: string | null;
  dataVencimento: string | null;
  dataPagamento: string | null;
  status: "ENVIADO" | "PAGO_TOTAL" | "PAGO_PARCIAL" | "ATRASADO" | "INADIMPLENTE";
}

export interface ImportarRetornoRequest {
  totalPago: number;
  totalGlosado: number;
}
