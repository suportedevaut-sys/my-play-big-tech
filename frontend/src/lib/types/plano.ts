export interface Procedimento {
  id: number;
  planoSaudeId: number;
  codigoTuss: string;
  descricao: string;
  valor: number;
  requerAutorizacao: boolean;
  ativo: boolean;
}

export interface PlanoSaude {
  id: number;
  nome: string;
  codigoOperadoraAns: string | null;
  tipo: "COOPERATIVA" | "SEGURADORA" | "AUTOGESTAO" | "FILANTROPIA";
  prazoFaturamentoDia: number;
  prazoPagamentoDias: number;
  portalUrl: string | null;
  contatoNome: string | null;
  contatoTelefone: string | null;
  contatoEmail: string | null;
  ativo: boolean;
  createdAt: string;
}

export interface PlanoSaudeRequest {
  nome: string;
  codigoOperadoraAns?: string;
  tipo?: string;
  prazoFaturamentoDia: number;
  prazoPagamentoDias: number;
  portalUrl?: string;
  contatoNome?: string;
  contatoTelefone?: string;
  contatoEmail?: string;
}

export interface ProcedimentoRequest {
  planoId: number;
  codigoTuss: string;
  descricao: string;
  valor: number;
  requerAutorizacao?: boolean;
}
