export interface DadosBancarios {
  id: number;
  banco: string;
  agencia: string;
  conta: string;
  tipoConta: string | null;
  pix: string | null;
}

export interface Terapeuta {
  id: number;
  nome: string;
  cpf: string;
  registroConselho: string | null;
  telefone: string | null;
  email: string | null;
  tipoContrato: "PJ" | "CLT" | "AUTONOMO";
  valorPorSessao: number;
  dataPagamento: "ULTIMO_DIA_UTIL" | "DIA_5" | "DIA_7" | "DIA_15";
  ativo: boolean;
  createdAt: string;
  dadosBancarios: DadosBancarios | null;
}

export interface DadosBancariosRequest {
  banco?: string;
  agencia?: string;
  conta?: string;
  tipoConta?: string;
  pix?: string;
}

export interface TerapeutaRequest {
  nome: string;
  cpf: string;
  registroConselho?: string;
  telefone?: string;
  email?: string;
  tipoContrato?: string;
  valorPorSessao: number;
  dataPagamento?: string;
  dadosBancarios?: DadosBancariosRequest;
}
