export interface Alerta {
  id: number;
  tipo: "FATURAMENTO_PROXIMO" | "FATURAMENTO_ATRASADO" | "GLOSA_PENDENTE" | "CARTEIRINHA_VENCENDO" | "PAGAMENTO_ATRASADO" | "PLANO_SUSPENSO";
  prioridade: "BAIXA" | "MEDIA" | "ALTA" | "CRITICA";
  titulo: string;
  mensagem: string;
  entityId: number | null;
  lida: boolean;
  createdAt: string;
}
