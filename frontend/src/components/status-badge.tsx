"use client";

import { cn } from "@/lib/utils";

type StatusVariant = "success" | "danger" | "warning" | "info" | "neutral";

interface StatusConfig {
  label: string;
  variant: StatusVariant;
}

const VARIANT_STYLES: Record<StatusVariant, string> = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
  danger: "bg-red-50 text-red-600 border-red-200/60",
  warning: "bg-amber-50 text-amber-700 border-amber-200/60",
  info: "bg-sky-50 text-sky-700 border-sky-200/60",
  neutral: "bg-slate-50 text-slate-500 border-slate-200/60",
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
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
          VARIANT_STYLES.neutral,
          className
        )}
      >
        {status}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
        VARIANT_STYLES[config.variant],
        className
      )}
    >
      <span
        className={cn(
          "mr-1.5 h-1.5 w-1.5 rounded-full",
          config.variant === "success" && "bg-emerald-500",
          config.variant === "danger" && "bg-red-500",
          config.variant === "warning" && "bg-amber-500",
          config.variant === "info" && "bg-sky-500",
          config.variant === "neutral" && "bg-slate-400",
        )}
      />
      {config.label}
    </span>
  );
}
