"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DollarSign, Plus, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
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
  createdAt: string;
}

interface Categoria {
  id: number;
  nome: string;
  tipo: string;
  cor: string;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(date: string | null) {
  if (!date) return "-";
  return new Date(date + "T00:00:00").toLocaleDateString("pt-BR");
}

const FORMA_PAGAMENTO_LABELS: Record<string, string> = {
  DINHEIRO: "Dinheiro",
  PIX: "PIX",
  CARTAO_CREDITO: "Cartao Credito",
  CARTAO_DEBITO: "Cartao Debito",
  PLANO: "Plano",
  TRANSFERENCIA: "Transferencia",
};

export default function LancamentosPage() {
  const queryClient = useQueryClient();
  const [criarOpen, setCriarOpen] = useState(false);

  const { data: lancamentos, isLoading } = useQuery({
    queryKey: ["lancamentos"],
    queryFn: () => api.get<Lancamento[]>("/financeiro/lancamentos").then((r) => r.data),
  });

  const pagarMutation = useMutation({
    mutationFn: (id: number) => api.put(`/financeiro/lancamentos/${id}/pagar`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
      toast.success("Lancamento marcado como pago");
    },
    onError: () => toast.error("Erro ao marcar como pago"),
  });

  const entradas = lancamentos?.filter((l) => l.tipo === "ENTRADA" && l.status === "PAGO")
    .reduce((sum, l) => sum + l.valor, 0) || 0;
  const saidas = lancamentos?.filter((l) => l.tipo === "SAIDA" && l.status === "PAGO")
    .reduce((sum, l) => sum + l.valor, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Lancamentos</h1>
          <p className="text-sm text-muted-foreground">Gerencie entradas e saidas financeiras</p>
        </div>
        <Button onClick={() => setCriarOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          Novo Lancamento
        </Button>
      </div>

      {/* Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Entradas (pagas)</p>
            <p className="text-xl font-bold text-green-600">{formatCurrency(entradas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Saidas (pagas)</p>
            <p className="text-xl font-bold text-red-600">{formatCurrency(saidas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Saldo</p>
            <p className={`text-xl font-bold ${entradas - saidas >= 0 ? "text-green-600" : "text-red-600"}`}>
              {formatCurrency(entradas - saidas)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela */}
      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !lancamentos?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <DollarSign className="h-10 w-10 mb-2" />
            <p className="text-sm">Nenhum lancamento encontrado</p>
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
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Forma</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lancamentos.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>
                    <span className={`text-xs font-medium ${l.tipo === "ENTRADA" ? "text-green-600" : "text-red-600"}`}>
                      {l.tipo === "ENTRADA" ? "Entrada" : "Saida"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.categoriaCor }} />
                      <span className="text-sm">{l.categoriaNome}</span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm">{l.descricao}</TableCell>
                  <TableCell className={`text-right font-medium ${l.tipo === "ENTRADA" ? "text-green-600" : "text-red-600"}`}>
                    {formatCurrency(l.valor)}
                  </TableCell>
                  <TableCell className="text-xs">{formatDate(l.dataVencimento)}</TableCell>
                  <TableCell className="text-xs">{formatDate(l.dataPagamento)}</TableCell>
                  <TableCell className="text-xs">
                    {l.formaPagamento ? FORMA_PAGAMENTO_LABELS[l.formaPagamento] || l.formaPagamento : "-"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge type="lancamento" status={l.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    {(l.status === "PENDENTE" || l.status === "ATRASADO") && (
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
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Dialog Criar */}
      <CriarLancamentoDialog open={criarOpen} onOpenChange={setCriarOpen} />
    </div>
  );
}

function CriarLancamentoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const queryClient = useQueryClient();
  const [tipo, setTipo] = useState("ENTRADA");
  const [categoriaId, setCategoriaId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [dataVencimento, setDataVencimento] = useState("");

  const { data: categorias } = useQuery({
    queryKey: ["categorias"],
    queryFn: () => api.get<Categoria[]>("/financeiro/categorias").then((r) => r.data),
    enabled: open,
  });

  const criarMutation = useMutation({
    mutationFn: () =>
      api.post("/financeiro/lancamentos", {
        tipo,
        categoriaId: Number(categoriaId),
        descricao,
        valor: Number(valor),
        dataVencimento,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
      onOpenChange(false);
      setTipo("ENTRADA");
      setCategoriaId("");
      setDescricao("");
      setValor("");
      setDataVencimento("");
      toast.success("Lancamento criado");
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Erro ao criar lancamento"),
  });

  const categoriasFiltradas = categorias?.filter((c) => c.tipo === tipo) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo Lancamento</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Tipo *</Label>
            <Select value={tipo} onValueChange={(v) => { if (v) { setTipo(v); setCategoriaId(""); } }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ENTRADA">Entrada</SelectItem>
                <SelectItem value="SAIDA">Saida</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Categoria *</Label>
            <Select value={categoriaId} onValueChange={(v) => v && setCategoriaId(v)}>
              <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                {categoriasFiltradas.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Descricao *</Label>
            <Input value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Valor *</Label>
              <Input type="number" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Vencimento *</Label>
              <Input type="date" value={dataVencimento} onChange={(e) => setDataVencimento(e.target.value)} />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            onClick={() => criarMutation.mutate()}
            disabled={criarMutation.isPending || !categoriaId || !descricao || !valor || !dataVencimento}
          >
            {criarMutation.isPending ? "Criando..." : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
