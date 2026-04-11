"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Search, Pencil, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { planosApi } from "@/lib/api/planos";
import type { PlanoSaude, PlanoSaudeRequest, Procedimento, ProcedimentoRequest } from "@/lib/types/plano";

const TIPO_LABEL: Record<string, string> = {
  COOPERATIVA: "Cooperativa",
  SEGURADORA: "Seguradora",
  AUTOGESTAO: "Autogestao",
  FILANTROPIA: "Filantropia",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function ProcedimentosSubtable({ planoId }: { planoId: number }) {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);

  const { data: procedimentos, isLoading } = useQuery({
    queryKey: ["procedimentos", planoId],
    queryFn: () => planosApi.listarProcedimentos(planoId),
  });

  const mutation = useMutation({
    mutationFn: (data: ProcedimentoRequest) => planosApi.criarProcedimento(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["procedimentos", planoId] });
      setFormOpen(false);
      toast.success("Procedimento adicionado");
    },
    onError: () => toast.error("Erro ao adicionar procedimento"),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    mutation.mutate({
      planoId,
      codigoTuss: form.get("codigoTuss") as string,
      descricao: form.get("descricao") as string,
      valor: parseFloat(form.get("valor") as string),
      requerAutorizacao: form.get("requerAutorizacao") === "on",
    });
  }

  return (
    <div className="px-6 pb-4 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Tabela de Procedimentos
        </p>
        <Button size="xs" variant="outline" onClick={() => setFormOpen(!formOpen)}>
          <Plus className="h-3 w-3 mr-1" />
          Adicionar
        </Button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="flex items-end gap-2 rounded-lg border bg-muted/20 p-3">
          <div className="space-y-1">
            <Label className="text-[10px]">Codigo TUSS</Label>
            <Input name="codigoTuss" required className="h-7 text-xs w-28" />
          </div>
          <div className="flex-1 space-y-1">
            <Label className="text-[10px]">Descricao</Label>
            <Input name="descricao" required className="h-7 text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px]">Valor (R$)</Label>
            <Input name="valor" type="number" step="0.01" required className="h-7 text-xs w-24" />
          </div>
          <div className="flex items-center gap-1.5 pb-0.5">
            <input type="checkbox" name="requerAutorizacao" id={`auth-${planoId}`} className="rounded" />
            <Label htmlFor={`auth-${planoId}`} className="text-[10px]">Autorizacao</Label>
          </div>
          <Button type="submit" size="xs" disabled={mutation.isPending}>
            Salvar
          </Button>
        </form>
      )}

      {isLoading ? (
        <Skeleton className="h-16 w-full" />
      ) : !procedimentos?.length ? (
        <p className="text-xs text-muted-foreground py-2">Nenhum procedimento cadastrado</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/20">
              <TableHead className="text-[10px]">Codigo</TableHead>
              <TableHead className="text-[10px]">Descricao</TableHead>
              <TableHead className="text-[10px]">Valor</TableHead>
              <TableHead className="text-[10px]">Autorizacao</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {procedimentos.map((proc) => (
              <TableRow key={proc.id}>
                <TableCell className="font-mono text-xs">{proc.codigoTuss}</TableCell>
                <TableCell className="text-xs">{proc.descricao}</TableCell>
                <TableCell className="font-mono text-xs">{formatMoney(proc.valor)}</TableCell>
                <TableCell>
                  <Badge
                    variant={proc.requerAutorizacao ? "destructive" : "secondary"}
                    className="text-[10px]"
                  >
                    {proc.requerAutorizacao ? "Sim" : "Nao"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

export default function PlanosPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<PlanoSaude | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [tipo, setTipo] = useState("COOPERATIVA");

  const { data: planos, isLoading } = useQuery({
    queryKey: ["planos"],
    queryFn: planosApi.listar,
  });

  const mutation = useMutation({
    mutationFn: (data: PlanoSaudeRequest) =>
      editando
        ? planosApi.atualizar(editando.id, data)
        : planosApi.criar(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["planos"] });
      setDialogOpen(false);
      setEditando(null);
      toast.success(editando ? "Plano atualizado" : "Plano cadastrado");
    },
    onError: () => toast.error("Erro ao salvar plano"),
  });

  function abrirNovo() {
    setEditando(null);
    setTipo("COOPERATIVA");
    setDialogOpen(true);
  }

  function abrirEdicao(p: PlanoSaude) {
    setEditando(p);
    setTipo(p.tipo);
    setDialogOpen(true);
  }

  function toggleExpand(id: number) {
    setExpanded(expanded === id ? null : id);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: PlanoSaudeRequest = {
      nome: form.get("nome") as string,
      codigoOperadoraAns: form.get("codigoOperadoraAns") as string || undefined,
      tipo,
      prazoFaturamentoDia: parseInt(form.get("prazoFaturamentoDia") as string),
      prazoPagamentoDias: parseInt(form.get("prazoPagamentoDias") as string),
      portalUrl: form.get("portalUrl") as string || undefined,
      contatoNome: form.get("contatoNome") as string || undefined,
      contatoTelefone: form.get("contatoTelefone") as string || undefined,
      contatoEmail: form.get("contatoEmail") as string || undefined,
    };
    mutation.mutate(data);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar plano..."
            className="pl-8 h-9 bg-muted/50"
            readOnly
          />
        </div>
        <Button onClick={abrirNovo} size="sm">
          <Plus className="h-4 w-4 mr-1" />
          Novo
        </Button>
      </div>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-[30px]"></TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Codigo ANS</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Faturamento (dia)</TableHead>
                <TableHead>Pgto (dias)</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !planos?.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    Nenhum plano encontrado
                  </TableCell>
                </TableRow>
              ) : (
                planos.map((p) => (
                  <>
                    <TableRow key={p.id} className="cursor-pointer">
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => toggleExpand(p.id)}
                        >
                          {expanded === p.id ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="font-medium">{p.nome}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {p.codigoOperadoraAns || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">
                          {TIPO_LABEL[p.tipo]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">Dia {p.prazoFaturamentoDia}</TableCell>
                      <TableCell className="text-xs">{p.prazoPagamentoDias} dias</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            abrirEdicao(p);
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                    {expanded === p.id && (
                      <TableRow key={`proc-${p.id}`}>
                        <TableCell colSpan={7} className="p-0 bg-muted/10">
                          <ProcedimentosSubtable planoId={p.id} />
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog Criar/Editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editando ? "Editar Plano" : "Novo Plano de Saude"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="nome">Nome *</Label>
                <Input id="nome" name="nome" defaultValue={editando?.nome} required autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="codigoOperadoraAns">Codigo ANS</Label>
                <Input
                  id="codigoOperadoraAns"
                  name="codigoOperadoraAns"
                  defaultValue={editando?.codigoOperadoraAns || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tipo</Label>
                <Select value={tipo} onValueChange={(v) => v && setTipo(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="COOPERATIVA">Cooperativa</SelectItem>
                    <SelectItem value="SEGURADORA">Seguradora</SelectItem>
                    <SelectItem value="AUTOGESTAO">Autogestao</SelectItem>
                    <SelectItem value="FILANTROPIA">Filantropia</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prazoFaturamentoDia">Dia Faturamento *</Label>
                <Input
                  id="prazoFaturamentoDia"
                  name="prazoFaturamentoDia"
                  type="number"
                  min="1"
                  max="31"
                  defaultValue={editando?.prazoFaturamentoDia || ""}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prazoPagamentoDias">Prazo Pgto (dias) *</Label>
                <Input
                  id="prazoPagamentoDias"
                  name="prazoPagamentoDias"
                  type="number"
                  min="1"
                  defaultValue={editando?.prazoPagamentoDias || ""}
                  required
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="portalUrl">Portal URL</Label>
                <Input
                  id="portalUrl"
                  name="portalUrl"
                  defaultValue={editando?.portalUrl || ""}
                />
              </div>

              <p className="col-span-2 text-xs font-medium text-muted-foreground uppercase tracking-wider pt-2">
                Contato
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="contatoNome">Nome</Label>
                <Input
                  id="contatoNome"
                  name="contatoNome"
                  defaultValue={editando?.contatoNome || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contatoTelefone">Telefone</Label>
                <Input
                  id="contatoTelefone"
                  name="contatoTelefone"
                  defaultValue={editando?.contatoTelefone || ""}
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="contatoEmail">Email</Label>
                <Input
                  id="contatoEmail"
                  name="contatoEmail"
                  type="email"
                  defaultValue={editando?.contatoEmail || ""}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
