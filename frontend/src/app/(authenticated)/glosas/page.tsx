"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  MessageSquare,
  CheckCircle2,
  XCircle,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { glosasApi } from "@/lib/api/glosas";
import type { Glosa, GlosaDashboard } from "@/lib/types/glosa";

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(date: string | null | undefined) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("pt-BR");
}

// Dialog para contestar glosa
function ContestarDialog({
  glosa,
  open,
  onOpenChange,
}: {
  glosa: Glosa | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [justificativa, setJustificativa] = useState("");

  const contestarMutation = useMutation({
    mutationFn: () => glosasApi.contestar(glosa!.id, justificativa),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["glosas"] });
      queryClient.invalidateQueries({ queryKey: ["glosas-dashboard"] });
      onOpenChange(false);
      setJustificativa("");
      toast.success("Glosa contestada com sucesso");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Erro ao contestar glosa");
    },
  });

  if (!glosa) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Contestar Glosa
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/20 p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{glosa.pacienteNome}</span>
            <Badge variant="outline" className="text-[10px]">{glosa.codigoGlosa}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Guia: {glosa.numeroGuia} | {glosa.procedimentoDescricao}
          </p>
          <p className="text-xs text-muted-foreground">
            Motivo: {glosa.motivo}
          </p>
          <p className="text-sm font-medium text-red-600">
            Valor: {formatCurrency(glosa.valorGlosado)}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label>Justificativa da Contestacao *</Label>
          <Textarea
            value={justificativa}
            onChange={(e) => setJustificativa(e.target.value)}
            placeholder="Descreva a justificativa para contestar esta glosa..."
            rows={4}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => contestarMutation.mutate()}
            disabled={contestarMutation.isPending || !justificativa.trim()}
          >
            {contestarMutation.isPending ? "Enviando..." : "Contestar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function GlosasPage() {
  const queryClient = useQueryClient();
  const [statusFiltro, setStatusFiltro] = useState<string>("TODOS");
  const [contestarGlosa, setContestarGlosa] = useState<Glosa | null>(null);
  const [contestarOpen, setContestarOpen] = useState(false);

  const { data: dashboard, isLoading: loadingDash } = useQuery({
    queryKey: ["glosas-dashboard"],
    queryFn: glosasApi.dashboard,
  });

  const { data: glosas, isLoading: loadingGlosas } = useQuery({
    queryKey: ["glosas", statusFiltro],
    queryFn: () => glosasApi.listar(statusFiltro === "TODOS" ? undefined : statusFiltro),
  });

  const aceitarMutation = useMutation({
    mutationFn: glosasApi.aceitar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["glosas"] });
      queryClient.invalidateQueries({ queryKey: ["glosas-dashboard"] });
      toast.success("Glosa aceita");
    },
    onError: () => toast.error("Erro ao aceitar glosa"),
  });

  const reverterMutation = useMutation({
    mutationFn: glosasApi.reverter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["glosas"] });
      queryClient.invalidateQueries({ queryKey: ["glosas-dashboard"] });
      toast.success("Glosa revertida");
    },
    onError: () => toast.error("Erro ao reverter glosa"),
  });

  function abrirContestar(g: Glosa) {
    setContestarGlosa(g);
    setContestarOpen(true);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold">Gestao de Glosas</h1>
        <p className="text-sm text-muted-foreground">
          Acompanhe, conteste e resolva glosas dos planos de saude
        </p>
      </div>

      {/* Dashboard Cards */}
      {loadingDash ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-16 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : dashboard ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Pendentes</p>
                    <p className="text-2xl font-bold">{dashboard.totalPendentes}</p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-500 opacity-40" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Contestadas</p>
                    <p className="text-2xl font-bold">{dashboard.totalContestadas}</p>
                  </div>
                  <MessageSquare className="h-8 w-8 text-blue-500 opacity-40" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Valor Pendente</p>
                    <p className="text-xl font-bold text-red-600">
                      {formatCurrency(dashboard.valorPendente)}
                    </p>
                  </div>
                  <TrendingDown className="h-8 w-8 text-red-500 opacity-40" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Valor Recuperado</p>
                    <p className="text-xl font-bold text-green-600">
                      {formatCurrency(dashboard.valorRecuperado)}
                    </p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-500 opacity-40" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Resumo aceitas/revertidas */}
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <XCircle className="h-3 w-3" />
              Aceitas: {dashboard.totalAceitas}
            </span>
            <span className="flex items-center gap-1">
              <RotateCcw className="h-3 w-3" />
              Revertidas: {dashboard.totalRevertidas}
            </span>
          </div>
        </>
      ) : null}

      {/* Filtro */}
      <div className="flex items-center gap-3">
        <Label className="text-sm">Status:</Label>
        <Select value={statusFiltro} onValueChange={(v) => v && setStatusFiltro(v)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODOS">Todos</SelectItem>
            <SelectItem value="PENDENTE">Pendente</SelectItem>
            <SelectItem value="CONTESTADA">Contestada</SelectItem>
            <SelectItem value="ACEITA">Aceita</SelectItem>
            <SelectItem value="REVERTIDA">Revertida</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela */}
      {loadingGlosas ? (
        <Skeleton className="h-40 w-full" />
      ) : !glosas?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <CheckCircle2 className="h-10 w-10 mb-2" />
            <p className="text-sm">Nenhuma glosa encontrada</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guia</TableHead>
                <TableHead>Paciente</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Codigo</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {glosas.map((g) => (
                <TableRow key={g.id}>
                  <TableCell className="font-mono text-xs">{g.numeroGuia}</TableCell>
                  <TableCell>{g.pacienteNome}</TableCell>
                  <TableCell>{g.planoNome}</TableCell>
                  <TableCell className="font-mono text-xs">{g.codigoGlosa}</TableCell>
                  <TableCell className="text-xs max-w-[200px] truncate" title={g.motivo}>
                    {g.motivo}
                  </TableCell>
                  <TableCell className="text-right text-red-600 font-medium">
                    {formatCurrency(g.valorGlosado)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge type="glosa" status={g.status} />
                  </TableCell>
                  <TableCell className="text-xs">{formatDate(g.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      {g.status === "PENDENTE" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs"
                            onClick={() => abrirContestar(g)}
                          >
                            <MessageSquare className="h-3 w-3 mr-1" />
                            Contestar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs text-muted-foreground"
                            onClick={() => aceitarMutation.mutate(g.id)}
                            disabled={aceitarMutation.isPending}
                          >
                            Aceitar
                          </Button>
                        </>
                      )}
                      {g.status === "CONTESTADA" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => reverterMutation.mutate(g.id)}
                          disabled={reverterMutation.isPending}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />
                          Reverter
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Dialog Contestar */}
      <ContestarDialog
        glosa={contestarGlosa}
        open={contestarOpen}
        onOpenChange={setContestarOpen}
      />
    </div>
  );
}
