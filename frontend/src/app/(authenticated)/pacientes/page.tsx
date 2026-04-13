"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Search, Pencil, Phone, Mail, Trash2, CreditCard } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { CPFInput, rawCpf } from "@/components/cpf-input";
import { pacientesApi } from "@/lib/api/pacientes";
import { planosApi } from "@/lib/api/planos";
import type { Paciente, PacienteRequest, PacientePlanoRequest } from "@/lib/types/paciente";

function formatCpf(cpf: string) {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function PlanoVinculoSection({ pacienteId, onPlanoAdded }: { pacienteId: number; onPlanoAdded: () => void }) {
  const [formOpen, setFormOpen] = useState(false);
  const [planoSelecionado, setPlanoSelecionado] = useState("");

  const { data: planosDisponiveis } = useQuery({
    queryKey: ["planos"],
    queryFn: planosApi.listar,
  });

  const vincularMutation = useMutation({
    mutationFn: (data: PacientePlanoRequest) => pacientesApi.vincularPlano(pacienteId, data),
    onSuccess: () => {
      onPlanoAdded();
      setFormOpen(false);
      setPlanoSelecionado("");
      toast.success("Plano vinculado");
    },
    onError: () => toast.error("Erro ao vincular plano"),
  });

  function handleVincular(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    vincularMutation.mutate({
      planoSaudeId: parseInt(planoSelecionado),
      numeroCarteirinha: form.get("numeroCarteirinha") as string,
      validadeCarteirinha: form.get("validadeCarteirinha") as string,
      planoPrincipal: form.get("planoPrincipal") === "on",
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Planos de Saude
        </p>
        <Button type="button" size="xs" variant="outline" onClick={() => setFormOpen(!formOpen)}>
          <Plus className="h-3 w-3 mr-1" />
          Vincular Plano
        </Button>
      </div>

      {formOpen && (
        <form onSubmit={handleVincular} className="rounded-lg border bg-muted/20 p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2 space-y-1">
              <Label className="text-[10px]">Plano *</Label>
              <Select value={planoSelecionado} onValueChange={(v) => v && setPlanoSelecionado(v)}>
                <SelectTrigger className="w-full h-8 text-xs">
                  <SelectValue placeholder="Selecione o plano" />
                </SelectTrigger>
                <SelectContent>
                  {planosDisponiveis?.filter(p => p.ativo).map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Carteirinha *</Label>
              <Input name="numeroCarteirinha" required className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px]">Validade *</Label>
              <Input name="validadeCarteirinha" type="date" required className="h-8 text-xs" />
            </div>
            <div className="flex items-center gap-1.5">
              <input type="checkbox" name="planoPrincipal" id="planoPrincipal" className="rounded" />
              <Label htmlFor="planoPrincipal" className="text-[10px]">Plano principal</Label>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="xs" disabled={vincularMutation.isPending || !planoSelecionado}>
              {vincularMutation.isPending ? "Vinculando..." : "Vincular"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function PlanosVinculadosList({ paciente }: { paciente: Paciente }) {
  if (!paciente.planos?.length) {
    return (
      <p className="text-xs text-muted-foreground py-1">
        Nenhum plano vinculado — paciente particular
      </p>
    );
  }

  return (
    <div className="space-y-1.5">
      {paciente.planos.map((pl) => (
        <div
          key={pl.id}
          className="flex items-center justify-between rounded-md border bg-muted/20 px-3 py-2"
        >
          <div className="flex items-center gap-3">
            <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
            <div>
              <p className="text-xs font-medium">{pl.planoSaudeNome}</p>
              <p className="text-[10px] text-muted-foreground">
                Carteirinha: {pl.numeroCarteirinha} | Validade: {new Date(pl.validadeCarteirinha + "T00:00:00").toLocaleDateString("pt-BR")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {pl.planoPrincipal && (
              <Badge variant="secondary" className="text-[10px]">Principal</Badge>
            )}
            <Badge
              variant={pl.carteirinhaValida ? "secondary" : "destructive"}
              className="text-[10px]"
            >
              {pl.carteirinhaValida ? "Valida" : "Vencida"}
            </Badge>
          </div>
        </div>
      ))}
    </div>
  );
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
    onError: (err: any) => {
      const msg = err.response?.data?.error || "Erro ao salvar paciente";
      const fields = err.response?.data?.fields;
      if (fields) {
        const details = Object.values(fields).join(", ");
        toast.error(`${msg}: ${details}`);
      } else {
        toast.error(msg);
      }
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

  function handlePlanoAdded() {
    queryClient.invalidateQueries({ queryKey: ["pacientes"] });
    // Recarregar o paciente atualizado pra refletir o plano novo
    if (editando) {
      pacientesApi.buscar(editando.id).then((atualizado) => {
        setEditando(atualizado);
      });
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: PacienteRequest = {
      nome: form.get("nome") as string,
      cpf: rawCpf(form.get("cpf") as string),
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
                      <StatusBadge type="financeiro" status={p.statusFinanceiro} />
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
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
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
                  key={editando?.id ?? "new"}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cpf">CPF *</Label>
                <CPFInput
                  id="cpf"
                  name="cpf"
                  defaultValue={editando?.cpf ?? ""}
                  required
                  key={`cpf-${editando?.id ?? "new"}`}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dataNascimento">Data Nascimento</Label>
                <Input
                  id="dataNascimento"
                  name="dataNascimento"
                  type="date"
                  defaultValue={editando?.dataNascimento || ""}
                  key={`dn-${editando?.id ?? "new"}`}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  name="telefone"
                  placeholder="(00) 00000-0000"
                  defaultValue={editando?.telefone || ""}
                  key={`tel-${editando?.id ?? "new"}`}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={editando?.email || ""}
                  key={`email-${editando?.id ?? "new"}`}
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="endereco">Endereco</Label>
                <Input
                  id="endereco"
                  name="endereco"
                  defaultValue={editando?.endereco || ""}
                  key={`end-${editando?.id ?? "new"}`}
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="observacoes">Observacoes</Label>
                <Textarea
                  id="observacoes"
                  name="observacoes"
                  rows={2}
                  defaultValue={editando?.observacoes || ""}
                  key={`obs-${editando?.id ?? "new"}`}
                />
              </div>
            </div>

            {/* Seção Planos — só aparece na edição */}
            {editando && (
              <>
                <Separator />
                <PlanosVinculadosList paciente={editando} />
                <PlanoVinculoSection pacienteId={editando.id} onPlanoAdded={handlePlanoAdded} />
              </>
            )}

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
