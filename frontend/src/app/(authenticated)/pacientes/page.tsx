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
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { pacientesApi } from "@/lib/api/pacientes";
import type { Paciente, PacienteRequest } from "@/lib/types/paciente";

function formatCpf(cpf: string) {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

export default function PacientesPage() {
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<Paciente | null>(null);

  const { data: pacientes, isLoading } = useQuery({
    queryKey: ["pacientes", busca],
    queryFn: () => pacientesApi.listar(busca || undefined),
  });

  const mutation = useMutation({
    mutationFn: (data: PacienteRequest) =>
      editando
        ? pacientesApi.atualizar(editando.id, data)
        : pacientesApi.criar(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pacientes"] });
      setDialogOpen(false);
      setEditando(null);
      toast.success(editando ? "Paciente atualizado" : "Paciente cadastrado");
    },
    onError: () => {
      toast.error("Erro ao salvar paciente");
    },
  });

  function abrirNovo() {
    setEditando(null);
    setDialogOpen(true);
  }

  function abrirEdicao(p: Paciente) {
    setEditando(p);
    setDialogOpen(true);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: PacienteRequest = {
      nome: form.get("nome") as string,
      cpf: (form.get("cpf") as string).replace(/\D/g, ""),
      telefone: form.get("telefone") as string || undefined,
      email: form.get("email") as string || undefined,
      dataNascimento: form.get("dataNascimento") as string || undefined,
      endereco: form.get("endereco") as string || undefined,
      observacoes: form.get("observacoes") as string || undefined,
    };
    mutation.mutate(data);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar estilo Odoo */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar paciente..."
            className="pl-8 h-9 bg-muted/50"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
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
                <TableHead>Contato</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !pacientes?.length ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    Nenhum paciente encontrado
                  </TableCell>
                </TableRow>
              ) : (
                pacientes.map((p) => (
                  <TableRow
                    key={p.id}
                    className="cursor-pointer"
                    onClick={() => abrirEdicao(p)}
                  >
                    <TableCell className="font-medium">{p.nome}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {formatCpf(p.cpf)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {p.telefone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {p.telefone}
                          </span>
                        )}
                        {p.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {p.email}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {p.planos?.length ? (
                        <div className="flex gap-1 flex-wrap">
                          {p.planos.map((pl) => (
                            <Badge key={pl.id} variant="secondary" className="text-[10px]">
                              {pl.planoSaudeNome}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Particular</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={p.statusFinanceiro === "EM_DIA" ? "secondary" : "destructive"}
                        className="text-[10px]"
                      >
                        {p.statusFinanceiro === "EM_DIA" ? "Em dia" : "Inadimplente"}
                      </Badge>
                    </TableCell>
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
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog Criar/Editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editando ? "Editar Paciente" : "Novo Paciente"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="nome">Nome *</Label>
                <Input
                  id="nome"
                  name="nome"
                  defaultValue={editando?.nome}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cpf">CPF *</Label>
                <Input
                  id="cpf"
                  name="cpf"
                  placeholder="00000000000"
                  defaultValue={editando?.cpf}
                  required
                  maxLength={14}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dataNascimento">Data Nascimento</Label>
                <Input
                  id="dataNascimento"
                  name="dataNascimento"
                  type="date"
                  defaultValue={editando?.dataNascimento || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  name="telefone"
                  placeholder="(00) 00000-0000"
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
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="endereco">Endereco</Label>
                <Input
                  id="endereco"
                  name="endereco"
                  defaultValue={editando?.endereco || ""}
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="observacoes">Observacoes</Label>
                <Textarea
                  id="observacoes"
                  name="observacoes"
                  rows={2}
                  defaultValue={editando?.observacoes || ""}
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
