"use client";

import { usePathname } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Search, Check, AlertTriangle, CreditCard, FileText, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { alertasApi } from "@/lib/api/alertas";
import type { Alerta } from "@/lib/types/alerta";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/pacientes": "Pacientes",
  "/terapeutas": "Terapeutas",
  "/planos": "Planos de Saude",
  "/recepcao": "Recepcao",
  "/recepcao/agenda": "Agenda do Dia",
  "/financeiro/lancamentos": "Lancamentos",
  "/financeiro/contas": "Contas",
  "/faturamento": "Faturamento TISS",
  "/glosas": "Glosas",
  "/payroll": "Folha de Pagamento",
  "/relatorios": "Relatorios",
  "/prontuarios": "Prontuarios",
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
  BAIXA: "text-muted-foreground",
  MEDIA: "text-yellow-600",
  ALTA: "text-orange-600",
  CRITICA: "text-red-600",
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
  const title = pageTitles[pathname || ""] || "Clinica Karine";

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
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card px-4 shadow-sm">
      <h1 className="text-base font-semibold">{title}</h1>

      <div className="ml-auto flex items-center gap-2">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar..."
            className="w-60 pl-8 h-9 bg-muted/50"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger className="relative h-9 w-9 inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground">
            <Bell className="h-4 w-4" />
            {naoLidas > 0 && (
              <Badge className="absolute -top-1 -right-1 h-4 min-w-4 p-0 flex items-center justify-center text-[10px]">
                {naoLidas > 99 ? "99+" : naoLidas}
              </Badge>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-sm font-semibold">Alertas</span>
              {naoLidas > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-6"
                  onClick={() => marcarTodasMutation.mutate()}
                >
                  <Check className="h-3 w-3 mr-1" />
                  Marcar todas
                </Button>
              )}
            </div>
            <DropdownMenuSeparator />
            {recentes.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                Nenhum alerta pendente
              </div>
            ) : (
              recentes.map((a) => {
                const Icon = TIPO_ICON[a.tipo] || Bell;
                return (
                  <DropdownMenuItem
                    key={a.id}
                    className="flex items-start gap-2.5 px-3 py-2.5 cursor-pointer"
                    onClick={() => marcarLidaMutation.mutate(a.id)}
                  >
                    <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${PRIORIDADE_COLOR[a.prioridade] || ""}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">{a.titulo}</p>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">{a.mensagem}</p>
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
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
