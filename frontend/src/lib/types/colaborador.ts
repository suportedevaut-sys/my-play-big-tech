export interface DadosBancarios {
  banco: string | null;
  agencia: string | null;
  conta: string | null;
  tipoConta: string | null;
  pix: string | null;
}

export type Setor = "TERAPIA" | "RECEPCAO" | "ADMINISTRATIVO" | "FINANCEIRO" | "SERVICOS_GERAIS" | "OUTROS";

export interface Colaborador {
  id: number;
  terapeutaId: number | null;
  terapeutaNome: string | null;
  terapeutaCpf: string | null;
  registroConselho: string | null;
  nome: string | null;
  cpf: string | null;
  cargo: string | null;
  setor: Setor | null;
  tipoContrato: "PJ" | "CLT" | "AUTONOMO";
  valorPorSessao: number | null;
  salarioFixo: number | null;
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
  terapeutaId?: number | null;
  nome?: string;
  cpf?: string;
  cargo?: string;
  setor?: string;
  tipoContrato: string;
  valorPorSessao?: number;
  salarioFixo?: number;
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
