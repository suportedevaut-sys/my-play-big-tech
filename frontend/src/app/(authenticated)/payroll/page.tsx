"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Wallet, Calculator, CheckCircle2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import api from "@/lib/api/client";

interface Folha {
  id: number;
  colaboradorId: number;
  terapeutaId: number;
  terapeutaNome: string;
  tipoContrato: string;
  pix: string | null;
  competencia: string;
  totalAtendimentos: number;
  valorPorSessao: number;
  valorBruto: number;
  totalAdiantamentos: number;
  outrosDescontos: number;
  valorLiquido: number;
  dataPagamento: string | null;
  status: string;
  calculadoEm: string | null;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(date: string | null) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("pt-BR");
}

function gerarCompetencias(): string[] {
  const hoje = new Date();
  const competencias: string[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    competencias.push(`${d.getFullYear()}-${mes}`);
  }
  return competencias;
}

function formatCompetencia(comp: string) {
  const [ano, mes] = comp.split("-");
  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${meses[Number(mes) - 1]}/${ano}`;
}

export default function PayrollPage() {
  const queryClient = useQueryClient();
  const competencias = gerarCompetencias();
  const [competencia, setCompetencia] = useState(competencias[0]);

  const { data: folhas, isLoading } = useQuery({
    queryKey: ["payroll", competencia],
    queryFn: () => api.get<Folha[]>(`/payroll/${competencia}`).then((r) => r.data),
  });

  const calcularMutation = useMutation({
    mutationFn: () => api.post(`/payroll/${competencia}/calcular`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", competencia] });
      toast.success("Folha calculada com sucesso");
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Erro ao calcular folha"),
  });

  const conferirMutation = useMutation({
    mutationFn: (id: number) => api.put(`/payroll/${id}/conferir`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", competencia] });
      toast.success("Folha conferida");
    },
    onError: () => toast.error("Erro ao conferir"),
  });

  const pagarMutation = useMutation({
    mutationFn: (id: number) => api.put(`/payroll/${id}/pagar`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", competencia] });
      toast.success("Pagamento registrado");
    },
    onError: () => toast.error("Erro ao registrar pagamento"),
  });

  const totalBruto = folhas?.reduce((sum, f) => sum + f.valorBruto, 0) || 0;
  const totalLiquido = folhas?.reduce((sum, f) => sum + f.valorLiquido, 0) || 0;
  const totalTerapeutas = folhas?.length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Folha de Pagamento</h1>
          <p className="text-sm text-muted-foreground">Calcule e gerencie pagamentos dos terapeutas</p>
        </div>
        <div className="flex gap-2">
          <Select value={competencia} onValueChange={(v) => v && setCompetencia(v)}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {competencias.map((c) => (
                <SelectItem key={c} value={c}>{formatCompetencia(c)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => calcularMutation.mutate()} disabled={calcularMutation.isPending}>
            <Calculator className="h-4 w-4 mr-1" />
            {calcularMutation.isPending ? "Calculando..." : "Calcular"}
          </Button>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Terapeutas</p>
              <p className="text-2xl font-bold">{totalTerapeutas}</p>
            </div>
            <Wallet className="h-8 w-8 text-primary opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Bruto</p>
              <p className="text-xl font-bold">{formatCurrency(totalBruto)}</p>
            </div>
            <Calculator className="h-8 w-8 text-blue-500 opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Liquido</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(totalLiquido)}</p>
            </div>
            <CreditCard className="h-8 w-8 text-green-500 opacity-40" />
          </CardContent>
        </Card>
      </div>

      {/* Tabela */}
      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !folhas?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Wallet className="h-10 w-10 mb-2" />
            <p className="text-sm">Nenhuma folha calculada para {formatCompetencia(competencia)}</p>
            <p className="text-xs mt-1">Clique em "Calcular" para gerar a folha</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Terapeuta</TableHead>
                <TableHead>PIX</TableHead>
                <TableHead className="text-center">Atendimentos</TableHead>
                <TableHead className="text-right">Valor/Sessao</TableHead>
                <TableHead className="text-right">Bruto</TableHead>
                <TableHead className="text-right">Descontos</TableHead>
                <TableHead className="text-right">Liquido</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {folhas.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="font-medium">{f.terapeutaNome}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[120px] truncate">
                    {f.pix || "-"}
                  </TableCell>
                  <TableCell className="text-center">{f.totalAtendimentos}</TableCell>
                  <TableCell className="text-right text-sm">{formatCurrency(f.valorPorSessao)}</TableCell>
                  <TableCell className="text-right text-sm">{formatCurrency(f.valorBruto)}</TableCell>
                  <TableCell className="text-right text-sm text-red-600">
                    {formatCurrency(f.totalAdiantamentos + f.outrosDescontos)}
                  </TableCell>
                  <TableCell className="text-right font-medium text-green-600">
                    {formatCurrency(f.valorLiquido)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge type="folha" status={f.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      {f.status === "CALCULADA" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => conferirMutation.mutate(f.id)}
                          disabled={conferirMutation.isPending}
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Conferir
                        </Button>
                      )}
                      {f.status === "CONFERIDA" && (
                        <Button
                          size="sm"
                          className="text-xs"
                          onClick={() => pagarMutation.mutate(f.id)}
                          disabled={pagarMutation.isPending}
                        >
                          <CreditCard className="h-3 w-3 mr-1" />
                          Pagar
                        </Button>
                      )}
                      {f.status === "PAGA" && (
                        <span className="text-xs text-muted-foreground">
                          {formatDate(f.dataPagamento)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
