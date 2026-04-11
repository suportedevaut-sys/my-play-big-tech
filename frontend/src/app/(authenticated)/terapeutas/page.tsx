"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Search, Pencil, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
import { terapeutasApi } from "@/lib/api/terapeutas";
import type { Terapeuta, TerapeutaRequest } from "@/lib/types/terapeuta";

const TIPO_CONTRATO_LABEL: Record<string, string> = {
  PJ: "PJ",
  CLT: "CLT",
  AUTONOMO: "Autonomo",
};

const DATA_PAGAMENTO_LABEL: Record<string, string> = {
  ULTIMO_DIA_UTIL: "Ultimo dia util",
  DIA_5: "Dia 5",
  DIA_7: "Dia 7",
  DIA_15: "Dia 15",
};

function formatCpf(cpf: string) {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export default function TerapeutasPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<Terapeuta | null>(null);
  const [tipoContrato, setTipoContrato] = useState("AUTONOMO");
  const [dataPagamento, setDataPagamento] = useState("ULTIMO_DIA_UTIL");
  const [tipoConta, setTipoConta] = useState("CORRENTE");

  const { data: terapeutas, isLoading } = useQuery({
    queryKey: ["terapeutas"],
    queryFn: terapeutasApi.listar,
  });

  const mutation = useMutation({
    mutationFn: (data: TerapeutaRequest) =>
      editando
        ? terapeutasApi.atualizar(editando.id, data)
        : terapeutasApi.criar(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["terapeutas"] });
      setDialogOpen(false);
      setEditando(null);
      toast.success(editando ? "Terapeuta atualizado" : "Terapeuta cadastrado");
    },
    onError: () => {
      toast.error("Erro ao salvar terapeuta");
    },
  });

  function abrirNovo() {
    setEditando(null);
    setTipoContrato("AUTONOMO");
    setDataPagamento("ULTIMO_DIA_UTIL");
    setTipoConta("CORRENTE");
    setDialogOpen(true);
  }

  function abrirEdicao(t: Terapeuta) {
    setEditando(t);
    setTipoContrato(t.tipoContrato);
    setDataPagamento(t.dataPagamento);
    setTipoConta(t.dadosBancarios?.tipoConta || "CORRENTE");
    setDialogOpen(true);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: TerapeutaRequest = {
      nome: form.get("nome") as string,
      cpf: (form.get("cpf") as string).replace(/\D/g, ""),
      registroConselho: form.get("registroConselho") as string || undefined,
      telefone: form.get("telefone") as string || undefined,
      email: form.get("email") as string || undefined,
      tipoContrato,
      valorPorSessao: parseFloat(form.get("valorPorSessao") as string),
      dataPagamento,
      dadosBancarios: {
        banco: form.get("banco") as string || undefined,
        agencia: form.get("agencia") as string || undefined,
        conta: form.get("conta") as string || undefined,
        tipoConta,
        pix: form.get("pix") as string || undefined,
      },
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
            placeholder="Buscar terapeuta..."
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
                <TableHead>Nome</TableHead>
                <TableHead>CPF</TableHead>
                <TableHead>CREFITO</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Contrato</TableHead>
                <TableHead>Valor/Sessao</TableHead>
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
              ) : !terapeutas?.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    Nenhum terapeuta encontrado
                  </TableCell>
                </TableRow>
              ) : (
                terapeutas.map((t) => (
                  <TableRow
                    key={t.id}
                    className="cursor-pointer"
                    onClick={() => abrirEdicao(t)}
                  >
                    <TableCell className="font-medium">{t.nome}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {formatCpf(t.cpf)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {t.registroConselho || "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {t.telefone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {t.telefone}
                          </span>
                        )}
                        {t.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {t.email}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[10px]">
                        {TIPO_CONTRATO_LABEL[t.tipoContrato]}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatMoney(t.valorPorSessao)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          abrirEdicao(t);
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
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
              {editando ? "Editar Terapeuta" : "Novo Terapeuta"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="nome">Nome *</Label>
                <Input id="nome" name="nome" defaultValue={editando?.nome} required autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cpf">CPF *</Label>
                <Input
                  id="cpf"
                  name="cpf"
                  placeholder="00000000000"
                  defaultValue={editando?.cpf}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="registroConselho">CREFITO</Label>
                <Input
                  id="registroConselho"
                  name="registroConselho"
                  defaultValue={editando?.registroConselho || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  name="telefone"
                  defaultValue={editando?.telefone || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={editando?.email || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tipo Contrato</Label>
                <Select value={tipoContrato} onValueChange={(v) => v && setTipoContrato(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PJ">PJ</SelectItem>
                    <SelectItem value="CLT">CLT</SelectItem>
                    <SelectItem value="AUTONOMO">Autonomo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="valorPorSessao">Valor/Sessao *</Label>
                <Input
                  id="valorPorSessao"
                  name="valorPorSessao"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={editando?.valorPorSessao || ""}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Data Pagamento</Label>
                <Select value={dataPagamento} onValueChange={(v) => v && setDataPagamento(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ULTIMO_DIA_UTIL">Ultimo dia util</SelectItem>
                    <SelectItem value="DIA_5">Dia 5</SelectItem>
                    <SelectItem value="DIA_7">Dia 7</SelectItem>
                    <SelectItem value="DIA_15">Dia 15</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Dados Bancarios
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="banco">Banco</Label>
                <Input
                  id="banco"
                  name="banco"
                  defaultValue={editando?.dadosBancarios?.banco || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agencia">Agencia</Label>
                <Input
                  id="agencia"
                  name="agencia"
                  defaultValue={editando?.dadosBancarios?.agencia || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="conta">Conta</Label>
                <Input
                  id="conta"
                  name="conta"
                  defaultValue={editando?.dadosBancarios?.conta || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tipo Conta</Label>
                <Select value={tipoConta} onValueChange={(v) => v && setTipoConta(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CORRENTE">Corrente</SelectItem>
                    <SelectItem value="POUPANCA">Poupanca</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="pix">Chave PIX</Label>
                <Input
                  id="pix"
                  name="pix"
                  defaultValue={editando?.dadosBancarios?.pix || ""}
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
