export interface DadosBancarios {
  banco: string | null;
  agencia: string | null;
  conta: string | null;
  tipoConta: string | null;
  pix: string | null;
}

export interface Colaborador {
  id: number;
  terapeutaId: number;
  terapeutaNome: string;
  terapeutaCpf: string;
  registroConselho: string | null;
  tipoContrato: "PJ" | "CLT" | "AUTONOMO";
  valorPorSessao: number;
  cargaHorariaSemanal: number | null;
  dataAdmissao: string;
  dataDemissao: string | null;
  dataPagamento: "ULTIMO_DIA_UTIL" | "DIA_5" | "DIA_7" | "DIA_15";
  status: "ATIVO" | "INATIVO" | "FERIAS" | "AFASTADO";
  observacoes: string | null;
  dadosBancarios: DadosBancarios | null;
  createdAt: string;
}

export interface ColaboradorRequest {
  terapeutaId: number;
  tipoContrato: string;
  valorPorSessao: number;
  cargaHorariaSemanal?: number;
  dataAdmissao: string;
  dataPagamento?: string;
  observacoes?: string;
  dadosBancarios?: {
    banco?: string;
    agencia?: string;
    conta?: string;
    tipoConta?: string;
    pix?: string;
  };
}

export interface HistoricoSalarial {
  id: number;
  valorAnterior: number;
  valorNovo: number;
  dataAlteracao: string;
  motivo: string | null;
}
