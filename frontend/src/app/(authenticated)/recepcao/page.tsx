"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CalendarCheck,
  Clock,
  User,
  Stethoscope,
  CreditCard,
  Banknote,
  Smartphone,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { MoneyInput } from "@/components/money-input";
import { atendimentosApi } from "@/lib/api/atendimentos";
import type { Atendimento, PagamentoParticularRequest } from "@/lib/types/atendimento";

const FORMAS_PAGAMENTO = [
  { value: "PIX", label: "PIX", icon: Smartphone },
  { value: "DINHEIRO", label: "Dinheiro", icon: Banknote },
  { value: "CARTAO_CREDITO", label: "Cartao Credito", icon: CreditCard },
  { value: "CARTAO_DEBITO", label: "Cartao Debito", icon: CreditCard },
  { value: "TRANSFERENCIA", label: "Transferencia", icon: Banknote },
] as const;

function formatHora(dataHora: string) {
  return new Date(dataHora).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function CaixaDialog({
  atendimento,
  open,
  onOpenChange,
}: {
  atendimento: Atendimento | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [formaPagamento, setFormaPagamento] = useState("");
  const [valor, setValor] = useState(0);

  const pagarMutation = useMutation({
    mutationFn: (data: PagamentoParticularRequest) =>
      atendimentosApi.cobrarParticular(atendimento!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["atendimentos-hoje"] });
      onOpenChange(false);
      setFormaPagamento("");
      setValor(0);
      toast.success("Pagamento registrado com sucesso");
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error || "Erro ao registrar pagamento";
      toast.error(msg);
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formaPagamento || valor <= 0) {
      toast.error("Preencha a forma de pagamento e o valor");
      return;
    }
    pagarMutation.mutate({
      formaPagamento: formaPagamento as PagamentoParticularRequest["formaPagamento"],
      valor,
    });
  }

  if (!atendimento) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Caixa — Pagamento Particular
          </DialogTitle>
        </DialogHeader>

        {/* Info do atendimento */}
        <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{atendimento.pacienteNome}</span>
            </div>
            <Badge variant="outline" className="text-[10px]">Particular</Badge>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Stethoscope className="h-3 w-3" />
              {atendimento.terapeutaNome}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatHora(atendimento.dataHora)}
            </span>
          </div>
          {atendimento.procedimentoDescricao && (
            <p className="text-xs text-muted-foreground">
              Procedimento: {atendimento.procedimentoDescricao}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Forma de Pagamento *</Label>
            <Select value={formaPagamento} onValueChange={(v) => v && setFormaPagamento(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {FORMAS_PAGAMENTO.map((fp) => (
                  <SelectItem key={fp.value} value={fp.value}>
                    <span className="flex items-center gap-2">
                      <fp.icon className="h-4 w-4" />
                      {fp.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Valor *</Label>
            <MoneyInput
              value={valor}
              onChange={setValor}
              autoFocus
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={pagarMutation.isPending || !formaPagamento || valor <= 0}
            >
              {pagarMutation.isPending ? "Processando..." : "Confirmar Pagamento"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function RecepcaoPage() {
  const queryClient = useQueryClient();
  const [caixaAtendimento, setCaixaAtendimento] = useState<Atendimento | null>(null);
  const [caixaOpen, setCaixaOpen] = useState(false);

  const { data: atendimentos, isLoading } = useQuery({
    queryKey: ["atendimentos-hoje"],
    queryFn: atendimentosApi.agendaHoje,
    refetchInterval: 30000,
  });

  const confirmarMutation = useMutation({
    mutationFn: atendimentosApi.confirmar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["atendimentos-hoje"] });
      toast.success("Atendimento confirmado");
    },
    onError: () => toast.error("Erro ao confirmar"),
  });

  const realizarMutation = useMutation({
    mutationFn: atendimentosApi.realizar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["atendimentos-hoje"] });
      toast.success("Atendimento realizado");
    },
    onError: () => toast.error("Erro ao realizar atendimento"),
  });

  function abrirCaixa(atendimento: Atendimento) {
    setCaixaAtendimento(atendimento);
    setCaixaOpen(true);
  }

  const isParticular = (a: Atendimento) => !a.pacientePlanoId;

  // Separar por status
  const agendados = atendimentos?.filter((a) => a.status === "AGENDADO") || [];
  const confirmados = atendimentos?.filter((a) => a.status === "CONFIRMADO") || [];
  const realizados = atendimentos?.filter((a) => a.status === "REALIZADO") || [];
  const cancelados = atendimentos?.filter((a) => a.status === "CANCELADO") || [];
  const total = atendimentos?.length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Recepcao — Painel do Dia</h1>
          <p className="text-sm text-muted-foreground capitalize">
            {new Date().toLocaleDateString("pt-BR", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{agendados.length}</p>
              <p className="text-[11px] text-muted-foreground">Aguardando</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-50">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{confirmados.length}</p>
              <p className="text-[11px] text-muted-foreground">Confirmados</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-50">
              <CalendarCheck className="h-4 w-4 text-sky-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{realizados.length}</p>
              <p className="text-[11px] text-muted-foreground">Realizados</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-50">
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{total}</p>
              <p className="text-[11px] text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Sem atendimentos */}
      {!isLoading && !atendimentos?.length && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <CalendarCheck className="h-10 w-10 mb-2 opacity-30" />
            <p className="text-sm">Nenhum atendimento agendado para hoje</p>
          </CardContent>
        </Card>
      )}

      {/* Aguardando confirmacao */}
      {agendados.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-slate-700">Aguardando Confirmacao ({agendados.length})</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {agendados
              .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime())
              .map((a) => (
              <AtendimentoCard
                key={a.id}
                atendimento={a}
                onConfirmar={() => confirmarMutation.mutate(a.id)}
                isParticular={isParticular(a)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Confirmados — prontos para realizar */}
      {confirmados.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-slate-700">Confirmados — Prontos para Atender ({confirmados.length})</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {confirmados
              .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime())
              .map((a) => (
              <AtendimentoCard
                key={a.id}
                atendimento={a}
                onRealizar={() => realizarMutation.mutate(a.id)}
                isParticular={isParticular(a)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Realizados — cobrar se particular */}
      {realizados.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-slate-700">Realizados ({realizados.length})</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {realizados
              .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime())
              .map((a) => (
              <AtendimentoCard
                key={a.id}
                atendimento={a}
                onCobrar={isParticular(a) ? () => abrirCaixa(a) : undefined}
                isParticular={isParticular(a)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Cancelados */}
      {cancelados.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-500">Cancelados ({cancelados.length})</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {cancelados.map((a) => (
              <AtendimentoCard
                key={a.id}
                atendimento={a}
                isParticular={isParticular(a)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Caixa Dialog */}
      <CaixaDialog
        atendimento={caixaAtendimento}
        open={caixaOpen}
        onOpenChange={setCaixaOpen}
      />
    </div>
  );
}

function AtendimentoCard({
  atendimento,
  onConfirmar,
  onRealizar,
  onCobrar,
  isParticular,
}: {
  atendimento: Atendimento;
  onConfirmar?: () => void;
  onRealizar?: () => void;
  onCobrar?: () => void;
  isParticular: boolean;
}) {
  const inadimplente = atendimento.statusFinanceiroPaciente === "INADIMPLENTE";
  const temAcao = (onConfirmar || onRealizar || onCobrar) && !inadimplente;

  return (
    <Card className={`transition-shadow hover:shadow-md ${inadimplente ? "border-red-300 bg-red-50/30" : ""}`}>
      <CardContent className="p-4 space-y-3">
        {/* Alerta inadimplente */}
        {inadimplente && (
          <div className="flex items-center gap-2 rounded-md bg-red-100 border border-red-200 px-3 py-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            <p className="text-xs font-semibold text-red-700">BLOQUEADO — Pagamento pendente</p>
          </div>
        )}

        {/* Header do card */}
        <div className="flex items-start justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-slate-400" />
              <p className="text-sm font-medium truncate">{atendimento.pacienteNome}</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground pl-5">
              <Clock className="h-3 w-3" />
              {formatHora(atendimento.dataHora)}
            </div>
          </div>
          <StatusBadge type="atendimento" status={atendimento.status} />
        </div>

        {/* Info */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Stethoscope className="h-3 w-3" />
            {atendimento.terapeutaNome}
          </div>
          {atendimento.procedimentoDescricao && (
            <p className="text-xs text-muted-foreground pl-4">
              {atendimento.procedimentoDescricao}
            </p>
          )}
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium mt-1 ${
              isParticular
                ? "bg-orange-50 text-orange-600 border-orange-200/60"
                : "bg-sky-50 text-sky-600 border-sky-200/60"
            }`}
          >
            {isParticular ? "Particular" : "Plano"}
          </span>
        </div>

        {/* Acoes */}
        {inadimplente && (onConfirmar || onRealizar) && (
          <p className="text-[11px] text-red-600 font-medium">Regularize o financeiro para liberar</p>
        )}
        {temAcao && (
          <div className="flex gap-2 pt-1">
            {onConfirmar && (
              <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={onConfirmar}>
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Confirmar
              </Button>
            )}
            {onRealizar && (
              <Button size="sm" className="flex-1 text-xs bg-emerald-600 hover:bg-emerald-700" onClick={onRealizar}>
                <Stethoscope className="h-3 w-3 mr-1" />
                Realizar
              </Button>
            )}
            {onCobrar && (
              <Button size="sm" className="flex-1 text-xs" onClick={onCobrar}>
                <CreditCard className="h-3 w-3 mr-1" />
                Cobrar
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
