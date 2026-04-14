"use client";

import { usePathname } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Search, Check, AlertTriangle, CreditCard, FileText, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { alertasApi } from "@/lib/api/alertas";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/pacientes": "Pacientes",
  "/terapeutas": "Terapeutas",
  "/planos": "Planos de Saude",
  "/recepcao": "Recepcao",
  "/recepcao/agenda": "Agenda",
  "/financeiro/lancamentos": "Lancamentos",
  "/financeiro/contas": "Contas",
  "/faturamento": "Faturamento TISS",
  "/glosas": "Glosas",
  "/payroll": "Folha de Pagamento",
  "/relatorios": "Relatorios",
  "/prontuarios": "Prontuarios",
  "/rh/colaboradores": "RH — Colaboradores",
};

const TIPO_ICON: Record<string, typeof Bell> = {
  FATURAMENTO_PROXIMO: FileText,
  FATURAMENTO_ATRASADO: AlertTriangle,
  GLOSA_PENDENTE: AlertTriangle,
  CARTEIRINHA_VENCENDO: Shield,
  PAGAMENTO_ATRASADO: CreditCard,
  PLANO_SUSPENSO: AlertTriangle,
};

const PRIORIDADE_COLOR: Record<string, string> = {
  BAIXA: "text-slate-400",
  MEDIA: "text-yellow-500",
  ALTA: "text-orange-500",
  CRITICA: "text-red-500",
};

function formatTimeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function Navbar() {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const title = pageTitles[pathname || ""] || "";

  const { data: contagem } = useQuery({
    queryKey: ["alertas-contagem"],
    queryFn: alertasApi.contagem,
    refetchInterval: 60000,
  });

  const { data: alertas } = useQuery({
    queryKey: ["alertas-recentes"],
    queryFn: () => alertasApi.listar(true),
    refetchInterval: 60000,
  });

  const marcarLidaMutation = useMutation({
    mutationFn: alertasApi.marcarLida,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alertas-contagem"] });
      queryClient.invalidateQueries({ queryKey: ["alertas-recentes"] });
    },
  });

  const marcarTodasMutation = useMutation({
    mutationFn: alertasApi.marcarTodasLidas,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alertas-contagem"] });
      queryClient.invalidateQueries({ queryKey: ["alertas-recentes"] });
    },
  });

  const naoLidas = contagem?.naoLidas || 0;
  const recentes = (alertas || []).slice(0, 8);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-slate-100 bg-white/80 backdrop-blur-md px-6">
      {/* Page title */}
      <div>
        <h1 className="text-sm font-semibold text-slate-900 tracking-tight">{title}</h1>
      </div>

      <div className="ml-auto flex items-center gap-3">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-300" />
          <input
            placeholder="Buscar..."
            className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-4 text-sm text-slate-600 placeholder:text-slate-300 outline-none transition-all focus:border-[#126B93] focus:ring-2 focus:ring-[#126B93]/10 focus:bg-white"
          />
        </div>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger className="relative h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors">
            <Bell className="h-4 w-4" />
            {naoLidas > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 h-4 min-w-4 flex items-center justify-center rounded-full text-[10px] font-semibold text-white px-1"
                style={{ background: "linear-gradient(135deg, #0e9aa7, #126B93)" }}
              >
                {naoLidas > 99 ? "99+" : naoLidas}
              </span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 rounded-xl shadow-xl border-slate-100">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Alertas</span>
              {naoLidas > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-6 text-[#126B93] hover:text-[#0e9aa7]"
                  onClick={() => marcarTodasMutation.mutate()}
                >
                  <Check className="h-3 w-3 mr-1" />
                  Marcar todas
                </Button>
              )}
            </div>
            <DropdownMenuSeparator className="bg-slate-100" />
            {recentes.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-300">
                Nenhum alerta pendente
              </div>
            ) : (
              recentes.map((a) => {
                const Icon = TIPO_ICON[a.tipo] || Bell;
                return (
                  <DropdownMenuItem
                    key={a.id}
                    className="flex items-start gap-3 px-4 py-3 cursor-pointer rounded-lg mx-1"
                    onClick={() => marcarLidaMutation.mutate(a.id)}
                  >
                    <div className="mt-0.5 p-1 rounded-md bg-slate-50">
                      <Icon className={`h-3.5 w-3.5 ${PRIORIDADE_COLOR[a.prioridade] || ""}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-700 truncate">{a.titulo}</p>
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{a.mensagem}</p>
                    </div>
                    <span className="text-[10px] text-slate-300 shrink-0 font-mono">
                      {formatTimeAgo(a.createdAt)}
                    </span>
                  </DropdownMenuItem>
                );
              })
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
