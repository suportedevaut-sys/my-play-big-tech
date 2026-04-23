export interface Atendimento {
  id: number;
  pacienteId: number;
  pacienteNome: string;
  pacientePlanoId: number | null;
  terapeutaId: number;
  terapeutaNome: string;
  procedimentoId: number | null;
  procedimentoDescricao: string | null;
  dataHora: string;
  status: "AGENDADO" | "CONFIRMADO" | "REALIZADO" | "CANCELADO" | "BLOQUEADO";
  statusFinanceiroPaciente: "EM_DIA" | "INADIMPLENTE";
  observacoes: string | null;
  createdAt: string;
}

export interface AtendimentoRequest {
  pacienteId: number;
  pacientePlanoId?: number;
  terapeutaId: number;
  procedimentoId?: number;
  dataHora: string;
  observacoes?: string;
}

export interface PagamentoParticularRequest {
  formaPagamento: "DINHEIRO" | "PIX" | "CARTAO_CREDITO" | "CARTAO_DEBITO" | "TRANSFERENCIA";
  valor: number;
}
