"use client";

import { Badge } from "@/components/ui/badge";

type StatusVariant = "success" | "danger" | "warning" | "info" | "neutral";

interface StatusConfig {
  label: string;
  variant: StatusVariant;
}

const VARIANT_MAP: Record<StatusVariant, "secondary" | "destructive" | "default" | "outline"> = {
  success: "secondary",
  danger: "destructive",
  warning: "default",
  info: "outline",
  neutral: "secondary",
};

// Status financeiro do paciente
const STATUS_FINANCEIRO: Record<string, StatusConfig> = {
  EM_DIA: { label: "Em dia", variant: "success" },
  INADIMPLENTE: { label: "Inadimplente", variant: "danger" },
};

// Status do atendimento
const STATUS_ATENDIMENTO: Record<string, StatusConfig> = {
  AGENDADO: { label: "Agendado", variant: "info" },
  CONFIRMADO: { label: "Confirmado", variant: "success" },
  REALIZADO: { label: "Realizado", variant: "success" },
  CANCELADO: { label: "Cancelado", variant: "neutral" },
  BLOQUEADO: { label: "Bloqueado", variant: "danger" },
};

// Status do lancamento financeiro
const STATUS_LANCAMENTO: Record<string, StatusConfig> = {
  PENDENTE: { label: "Pendente", variant: "warning" },
  PAGO: { label: "Pago", variant: "success" },
  ATRASADO: { label: "Atrasado", variant: "danger" },
  CANCELADO: { label: "Cancelado", variant: "neutral" },
};

// Status da folha de pagamento
const STATUS_FOLHA: Record<string, StatusConfig> = {
  CALCULADA: { label: "Calculada", variant: "info" },
  CONFERIDA: { label: "Conferida", variant: "warning" },
  PAGA: { label: "Paga", variant: "success" },
};

// Status do faturamento
const STATUS_FATURAMENTO: Record<string, StatusConfig> = {
  ENVIADO: { label: "Enviado", variant: "info" },
  PAGO_TOTAL: { label: "Pago Total", variant: "success" },
  PAGO_PARCIAL: { label: "Pago Parcial", variant: "warning" },
  ATRASADO: { label: "Atrasado", variant: "danger" },
  INADIMPLENTE: { label: "Inadimplente", variant: "danger" },
};

// Status da glosa
const STATUS_GLOSA: Record<string, StatusConfig> = {
  PENDENTE: { label: "Pendente", variant: "warning" },
  CONTESTADA: { label: "Contestada", variant: "info" },
  ACEITA: { label: "Aceita", variant: "neutral" },
  REVERTIDA: { label: "Revertida", variant: "success" },
};

// Status da guia TISS
const STATUS_GUIA: Record<string, StatusConfig> = {
  PENDENTE: { label: "Pendente", variant: "warning" },
  ENVIADA: { label: "Enviada", variant: "info" },
  PAGA: { label: "Paga", variant: "success" },
  GLOSADA_TOTAL: { label: "Glosada Total", variant: "danger" },
  GLOSADA_PARCIAL: { label: "Glosada Parcial", variant: "warning" },
};

// Status do prontuario
const STATUS_PRONTUARIO: Record<string, StatusConfig> = {
  ABERTO: { label: "Aberto", variant: "info" },
  ALTA: { label: "Alta", variant: "success" },
  ENCERRADO: { label: "Encerrado", variant: "neutral" },
};

// Status do lote TISS
const STATUS_LOTE: Record<string, StatusConfig> = {
  ABERTO: { label: "Aberto", variant: "info" },
  ENVIADO: { label: "Enviado", variant: "warning" },
  PROCESSADO: { label: "Processado", variant: "success" },
};

const STATUS_MAPS: Record<string, Record<string, StatusConfig>> = {
  financeiro: STATUS_FINANCEIRO,
  atendimento: STATUS_ATENDIMENTO,
  lancamento: STATUS_LANCAMENTO,
  folha: STATUS_FOLHA,
  faturamento: STATUS_FATURAMENTO,
  glosa: STATUS_GLOSA,
  guia: STATUS_GUIA,
  lote: STATUS_LOTE,
  prontuario: STATUS_PRONTUARIO,
};

interface StatusBadgeProps {
  type: keyof typeof STATUS_MAPS;
  status: string;
  className?: string;
}

export function StatusBadge({ type, status, className }: StatusBadgeProps) {
  const map = STATUS_MAPS[type];
  const config = map?.[status];

  if (!config) {
    return (
      <Badge variant="outline" className={`text-[10px] ${className ?? ""}`}>
        {status}
      </Badge>
    );
  }

  return (
    <Badge variant={VARIANT_MAP[config.variant]} className={`text-[10px] ${className ?? ""}`}>
      {config.label}
    </Badge>
  );
}
