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
import { Skeleton } from "@/components/ui/skeleton";
import { terapeutasApi } from "@/lib/api/terapeutas";
import type { Terapeuta, TerapeutaRequest } from "@/lib/types/terapeuta";

function formatCpf(cpf: string) {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

export default function TerapeutasPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<Terapeuta | null>(null);
  const [busca, setBusca] = useState("");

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
    setDialogOpen(true);
  }

  function abrirEdicao(t: Terapeuta) {
    setEditando(t);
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
    };
    mutation.mutate(data);
  }

  const filtrados = terapeutas?.filter((t) => {
    if (!busca) return true;
    const termo = busca.toLowerCase();
    const termoCpf = termo.replace(/\D/g, "");
    return t.nome.toLowerCase().includes(termo) || (termoCpf && t.cpf.includes(termoCpf));
  });

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou CPF..."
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
                <TableHead>CREFITO</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Especialidades</TableHead>
                <TableHead>Status</TableHead>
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
              ) : !filtrados?.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    Nenhum terapeuta encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filtrados.map((t) => (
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
                      <div className="flex gap-1 flex-wrap">
                        {t.especialidades?.map((esp) => (
                          <Badge key={esp} variant="secondary" className="text-[10px]">
                            {esp}
                          </Badge>
                        )) || <span className="text-xs text-muted-foreground">-</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={t.ativo ? "default" : "secondary"} className="text-[10px]">
                        {t.ativo ? "Ativo" : "Inativo"}
                      </Badge>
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
        <DialogContent className="sm:max-w-md">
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
