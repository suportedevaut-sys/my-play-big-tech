"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Receipt, CheckCircle2, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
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

interface Lancamento {
  id: number;
  tipo: string;
  categoriaId: number;
  categoriaNome: string;
  categoriaCor: string;
  descricao: string;
  valor: number;
  dataVencimento: string;
  dataPagamento: string | null;
  formaPagamento: string | null;
  status: string;
  pacienteNome: string | null;
  terapeutaNome: string | null;
  planoSaudeNome: string | null;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(date: string | null) {
  if (!date) return "-";
  return new Date(date + "T00:00:00").toLocaleDateString("pt-BR");
}

export default function ContasPage() {
  const queryClient = useQueryClient();
  const [filtro, setFiltro] = useState<"TODOS" | "PENDENTE" | "ATRASADO">("TODOS");
  const [tipoFiltro, setTipoFiltro] = useState<"TODOS" | "ENTRADA" | "SAIDA">("TODOS");

  const { data: lancamentos, isLoading } = useQuery({
    queryKey: ["lancamentos"],
    queryFn: () => api.get<Lancamento[]>("/financeiro/lancamentos").then((r) => r.data),
  });

  const pagarMutation = useMutation({
    mutationFn: (id: number) => api.put(`/financeiro/lancamentos/${id}/pagar`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
      toast.success("Conta marcada como paga");
    },
    onError: () => toast.error("Erro ao marcar como paga"),
  });

  const contasFiltradas = lancamentos
    ?.filter((l) => {
      if (filtro === "TODOS") return l.status !== "PAGO" && l.status !== "CANCELADO";
      return l.status === filtro;
    })
    .filter((l) => {
      if (tipoFiltro === "TODOS") return true;
      return l.tipo === tipoFiltro;
    })
    .sort((a, b) => new Date(a.dataVencimento).getTime() - new Date(b.dataVencimento).getTime())
    || [];

  const aReceber = lancamentos
    ?.filter((l) => l.tipo === "ENTRADA" && (l.status === "PENDENTE" || l.status === "ATRASADO"))
    .reduce((sum, l) => sum + l.valor, 0) || 0;

  const aPagar = lancamentos
    ?.filter((l) => l.tipo === "SAIDA" && (l.status === "PENDENTE" || l.status === "ATRASADO"))
    .reduce((sum, l) => sum + l.valor, 0) || 0;

  const atrasadas = lancamentos?.filter((l) => l.status === "ATRASADO").length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Contas a Pagar / Receber</h1>
        <p className="text-sm text-muted-foreground">Acompanhe contas pendentes e atrasadas</p>
      </div>

      {/* Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">A Receber</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(aReceber)}</p>
            </div>
            <ArrowDownCircle className="h-8 w-8 text-green-500 opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">A Pagar</p>
              <p className="text-xl font-bold text-red-600">{formatCurrency(aPagar)}</p>
            </div>
            <ArrowUpCircle className="h-8 w-8 text-red-500 opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Atrasadas</p>
              <p className="text-2xl font-bold text-orange-600">{atrasadas}</p>
            </div>
            <Receipt className="h-8 w-8 text-orange-500 opacity-40" />
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex gap-3">
        <Select value={filtro} onValueChange={(v) => v && setFiltro(v as typeof filtro)}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="TODOS">Pendentes + Atrasadas</SelectItem>
            <SelectItem value="PENDENTE">Somente Pendentes</SelectItem>
            <SelectItem value="ATRASADO">Somente Atrasadas</SelectItem>
          </SelectContent>
        </Select>
        <Select value={tipoFiltro} onValueChange={(v) => v && setTipoFiltro(v as typeof tipoFiltro)}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="TODOS">Todos</SelectItem>
            <SelectItem value="ENTRADA">A Receber</SelectItem>
            <SelectItem value="SAIDA">A Pagar</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela */}
      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !contasFiltradas.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Receipt className="h-10 w-10 mb-2" />
            <p className="text-sm">Nenhuma conta pendente</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Descricao</TableHead>
                <TableHead>Referente a</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contasFiltradas.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>
                    <span className={`text-xs font-medium ${l.tipo === "ENTRADA" ? "text-green-600" : "text-red-600"}`}>
                      {l.tipo === "ENTRADA" ? "Receber" : "Pagar"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.categoriaCor }} />
                      <span className="text-sm">{l.categoriaNome}</span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[180px] truncate text-sm">{l.descricao}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {l.pacienteNome || l.terapeutaNome || l.planoSaudeNome || "-"}
                  </TableCell>
                  <TableCell className={`text-right font-medium ${l.tipo === "ENTRADA" ? "text-green-600" : "text-red-600"}`}>
                    {formatCurrency(l.valor)}
                  </TableCell>
                  <TableCell className="text-xs">{formatDate(l.dataVencimento)}</TableCell>
                  <TableCell>
                    <StatusBadge type="lancamento" status={l.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs"
                      onClick={() => pagarMutation.mutate(l.id)}
                      disabled={pagarMutation.isPending}
                    >
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Pagar
                    </Button>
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
