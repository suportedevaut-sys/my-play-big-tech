"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Search, Pencil, UserX, UserCheck, Clock, Banknote, History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { SearchableSelect } from "@/components/searchable-select";
import { MoneyInput } from "@/components/money-input";
import { rhApi } from "@/lib/api/rh";
import { terapeutasApi } from "@/lib/api/terapeutas";
import type { Colaborador, ColaboradorRequest } from "@/lib/types/colaborador";

const TIPO_CONTRATO_LABEL: Record<string, string> = {
  PJ: "PJ",
  CLT: "CLT",
  AUTONOMO: "Autônomo",
};

const SETOR_LABEL: Record<string, string> = {
  TERAPIA: "Terapia",
  RECEPCAO: "Recepção",
  ADMINISTRATIVO: "Administrativo",
  FINANCEIRO: "Financeiro",
  SERVICOS_GERAIS: "Serviços Gerais",
  OUTROS: "Outros",
};

const DATA_PAGAMENTO_LABEL: Record<string, string> = {
  ULTIMO_DIA_UTIL: "Último dia útil",
  DIA_5: "Dia 5",
  DIA_7: "Dia 7",
  DIA_15: "Dia 15",
};

const STATUS_LABEL: Record<string, string> = {
  ATIVO: "Ativo",
  INATIVO: "Inativo",
  FERIAS: "Férias",
  AFASTADO: "Afastado",
};

function formatCpf(cpf: string) {
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("pt-BR");
}

export default function ColaboradoresPage() {
  const queryClient = useQueryClient();
  const [admitirOpen, setAdmitirOpen] = useState(false);
  const [editando, setEditando] = useState<Colaborador | null>(null);
  const [editarOpen, setEditarOpen] = useState(false);
  const [demitirOpen, setDemitirOpen] = useState(false);
  const [demitirColaborador, setDemitirColaborador] = useState<Colaborador | null>(null);
  const [historicoOpen, setHistoricoOpen] = useState(false);
  const [historicoColaboradorId, setHistoricoColaboradorId] = useState<number | null>(null);
  const [mostrarInativos, setMostrarInativos] = useState(false);
  const [busca, setBusca] = useState("");
  const [tipoContratoFiltro, setTipoContratoFiltro] = useState<string>("TODOS");
  const [setorFiltro, setSetorFiltro] = useState<string>("TODOS");

  const { data: colaboradores, isLoading } = useQuery({
    queryKey: ["colaboradores", mostrarInativos],
    queryFn: () => rhApi.listar(!mostrarInativos),
  });

  const reativarMutation = useMutation({
    mutationFn: rhApi.reativar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      toast.success("Colaborador reativado");
    },
    onError: () => toast.error("Erro ao reativar"),
  });

  const filtrados = colaboradores?.filter((c) => {
    const nome = (c.nome ?? c.terapeutaNome ?? "").toLowerCase();
    const cpf = (c.cpf ?? c.terapeutaCpf ?? "").replace(/\D/g, "");
    const buscaMatch =
      nome.includes(busca.toLowerCase()) ||
      cpf.includes(busca.replace(/\D/g, ""));
    const contratoMatch = tipoContratoFiltro === "TODOS" || c.tipoContrato === tipoContratoFiltro;
    const setorMatch = setorFiltro === "TODOS" || c.setor === setorFiltro;
    return buscaMatch && contratoMatch && setorMatch;
  });

  const ativos = filtrados?.filter((c) => c.status === "ATIVO" || c.status === "FERIAS") || [];
  const inativos = filtrados?.filter((c) => c.status === "INATIVO" || c.status === "AFASTADO") || [];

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
        <div className="flex items-center gap-2">
          <Select value={tipoContratoFiltro} onValueChange={(v) => v && setTipoContratoFiltro(v)}>
            <SelectTrigger className="h-9 w-[130px]">
              <SelectValue placeholder="Contrato" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos contratos</SelectItem>
              <SelectItem value="CLT">CLT</SelectItem>
              <SelectItem value="PJ">PJ</SelectItem>
              <SelectItem value="AUTONOMO">Autônomo</SelectItem>
            </SelectContent>
          </Select>
          <Select value={setorFiltro} onValueChange={(v) => v && setSetorFiltro(v)}>
            <SelectTrigger className="h-9 w-[150px]">
              <SelectValue placeholder="Setor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos setores</SelectItem>
              <SelectItem value="TERAPIA">Terapia</SelectItem>
              <SelectItem value="RECEPCAO">Recepção</SelectItem>
              <SelectItem value="ADMINISTRATIVO">Administrativo</SelectItem>
              <SelectItem value="FINANCEIRO">Financeiro</SelectItem>
              <SelectItem value="SERVICOS_GERAIS">Serviços Gerais</SelectItem>
              <SelectItem value="OUTROS">Outros</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMostrarInativos(!mostrarInativos)}
          >
            {mostrarInativos ? "Ocultar inativos" : "Mostrar inativos"}
          </Button>
          <Button onClick={() => setAdmitirOpen(true)} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            Admitir
          </Button>
        </div>
      </div>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Nome</TableHead>
                <TableHead>CPF</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Contrato</TableHead>
                <TableHead>Remuneração</TableHead>
                <TableHead>Admissão</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[120px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !filtrados?.length ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                    Nenhum colaborador encontrado
                  </TableCell>
                </TableRow>
              ) : (
                [...ativos, ...inativos].map((c) => {
                  const nomeExibir = c.nome ?? c.terapeutaNome ?? "—";
                  const cpfExibir = c.cpf ?? c.terapeutaCpf;
                  const remuneracao = c.valorPorSessao != null
                    ? `${formatMoney(c.valorPorSessao)}/sessão`
                    : c.salarioFixo != null
                      ? `${formatMoney(c.salarioFixo)} fixo`
                      : "—";
                  return (
                  <TableRow key={c.id} className={c.status === "INATIVO" ? "opacity-50" : ""}>
                    <TableCell className="font-medium">{nomeExibir}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {cpfExibir ? formatCpf(cpfExibir) : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.setor ? SETOR_LABEL[c.setor] : "—"}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        c.tipoContrato === "CLT" ? "bg-sky-50 text-sky-600 border-sky-200/60" :
                        c.tipoContrato === "PJ" ? "bg-orange-50 text-orange-600 border-orange-200/60" :
                        "bg-slate-50 text-slate-500 border-slate-200/60"
                      }`}>
                        {TIPO_CONTRATO_LABEL[c.tipoContrato]}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{remuneracao}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDate(c.dataAdmissao)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {DATA_PAGAMENTO_LABEL[c.dataPagamento]}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        c.status === "ATIVO" ? "bg-emerald-50 text-emerald-700 border-emerald-200/60" :
                        c.status === "INATIVO" ? "bg-red-50 text-red-600 border-red-200/60" :
                        c.status === "FERIAS" ? "bg-amber-50 text-amber-700 border-amber-200/60" :
                        "bg-slate-50 text-slate-500 border-slate-200/60"
                      }`}>
                        {STATUS_LABEL[c.status]}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          title="Editar"
                          onClick={() => { setEditando(c); setEditarOpen(true); }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          title="Histórico salarial"
                          onClick={() => { setHistoricoColaboradorId(c.id); setHistoricoOpen(true); }}
                        >
                          <History className="h-3 w-3" />
                        </Button>
                        {c.status === "ATIVO" || c.status === "FERIAS" ? (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            title="Demitir"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => { setDemitirColaborador(c); setDemitirOpen(true); }}
                          >
                            <UserX className="h-3 w-3" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            title="Reativar"
                            className="text-emerald-500 hover:text-emerald-700"
                            onClick={() => reativarMutation.mutate(c.id)}
                          >
                            <UserCheck className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog Admitir */}
      <AdmitirDialog
        open={admitirOpen}
        onOpenChange={setAdmitirOpen}
      />

      {/* Dialog Editar */}
      <EditarDialog
        open={editarOpen}
        onOpenChange={setEditarOpen}
        colaborador={editando}
      />

      {/* Dialog Demitir */}
      <DemitirDialog
        open={demitirOpen}
        onOpenChange={setDemitirOpen}
        colaborador={demitirColaborador}
      />

      {/* Dialog Histórico */}
      <HistoricoDialog
        open={historicoOpen}
        onOpenChange={setHistoricoOpen}
        colaboradorId={historicoColaboradorId}
      />
    </div>
  );
}

// --- Dialog Admitir ---

function AdmitirDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const queryClient = useQueryClient();
  const [terapeutaId, setTerapeutaId] = useState("");
  const [tipoContrato, setTipoContrato] = useState("AUTONOMO");
  const [valorPorSessao, setValorPorSessao] = useState(0);
  const [dataPagamento, setDataPagamento] = useState("ULTIMO_DIA_UTIL");
  const [tipoConta, setTipoConta] = useState("CORRENTE");

  const { data: terapeutas } = useQuery({
    queryKey: ["terapeutas"],
    queryFn: terapeutasApi.listar,
    enabled: open,
  });

  const mutation = useMutation({
    mutationFn: (data: ColaboradorRequest) => rhApi.admitir(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      onOpenChange(false);
      resetForm();
      toast.success("Colaborador admitido com sucesso");
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Erro ao admitir"),
  });

  function resetForm() {
    setTerapeutaId("");
    setTipoContrato("AUTONOMO");
    setValorPorSessao(0);
    setDataPagamento("ULTIMO_DIA_UTIL");
    setTipoConta("CORRENTE");
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    mutation.mutate({
      terapeutaId: Number(terapeutaId),
      tipoContrato,
      valorPorSessao,
      cargaHorariaSemanal: form.get("cargaHoraria") ? Number(form.get("cargaHoraria")) : undefined,
      dataAdmissao: form.get("dataAdmissao") as string,
      dataPagamento,
      observacoes: (form.get("observacoes") as string) || undefined,
      dadosBancarios: {
        banco: (form.get("banco") as string) || undefined,
        agencia: (form.get("agencia") as string) || undefined,
        conta: (form.get("conta") as string) || undefined,
        tipoConta,
        pix: (form.get("pix") as string) || undefined,
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Admitir Colaborador</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Terapeuta *</Label>
            <SearchableSelect
              options={terapeutas?.map((t) => ({ value: String(t.id), label: t.nome, detail: t.cpf })) || []}
              value={terapeutaId}
              onValueChange={setTerapeutaId}
              placeholder="Selecione o terapeuta..."
              searchPlaceholder="Buscar por nome..."
              emptyMessage="Nenhum terapeuta encontrado"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Tipo Contrato *</Label>
              <Select value={tipoContrato} onValueChange={(v) => v && setTipoContrato(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PJ">PJ</SelectItem>
                  <SelectItem value="CLT">CLT</SelectItem>
                  <SelectItem value="AUTONOMO">Autônomo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Valor/Sessão *</Label>
              <MoneyInput value={valorPorSessao} onChange={setValorPorSessao} />
            </div>
            <div className="space-y-1.5">
              <Label>Data Admissão *</Label>
              <Input type="date" name="dataAdmissao" required defaultValue={new Date().toISOString().split("T")[0]} />
            </div>
            <div className="space-y-1.5">
              <Label>Data Pagamento</Label>
              <Select value={dataPagamento} onValueChange={(v) => v && setDataPagamento(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ULTIMO_DIA_UTIL">Último dia útil</SelectItem>
                  <SelectItem value="DIA_5">Dia 5</SelectItem>
                  <SelectItem value="DIA_7">Dia 7</SelectItem>
                  <SelectItem value="DIA_15">Dia 15</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Carga Horária Semanal</Label>
              <Input type="number" name="cargaHoraria" placeholder="Ex: 40" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Observações</Label>
            <Input name="observacoes" placeholder="Opcional" />
          </div>

          <Separator />
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Dados Bancários
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Banco</Label>
              <Input name="banco" />
            </div>
            <div className="space-y-1.5">
              <Label>Agência</Label>
              <Input name="agencia" />
            </div>
            <div className="space-y-1.5">
              <Label>Conta</Label>
              <Input name="conta" />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo Conta</Label>
              <Select value={tipoConta} onValueChange={(v) => v && setTipoConta(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CORRENTE">Corrente</SelectItem>
                  <SelectItem value="POUPANCA">Poupança</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Chave PIX</Label>
              <Input name="pix" />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={mutation.isPending || !terapeutaId || valorPorSessao <= 0}>
              {mutation.isPending ? "Admitindo..." : "Admitir"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Dialog Editar ---

function EditarDialog({ open, onOpenChange, colaborador }: { open: boolean; onOpenChange: (v: boolean) => void; colaborador: Colaborador | null }) {
  const queryClient = useQueryClient();
  const [tipoContrato, setTipoContrato] = useState("");
  const [valorPorSessao, setValorPorSessao] = useState(0);
  const [dataPagamento, setDataPagamento] = useState("");
  const [tipoConta, setTipoConta] = useState("CORRENTE");

  // Sync state when colaborador changes
  const [lastId, setLastId] = useState<number | null>(null);
  if (colaborador && colaborador.id !== lastId) {
    setLastId(colaborador.id);
    setTipoContrato(colaborador.tipoContrato);
    setValorPorSessao(colaborador.valorPorSessao ?? 0);
    setDataPagamento(colaborador.dataPagamento);
    setTipoConta(colaborador.dadosBancarios?.tipoConta || "CORRENTE");
  }

  const mutation = useMutation({
    mutationFn: (data: Partial<ColaboradorRequest>) => rhApi.atualizar(colaborador!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      onOpenChange(false);
      toast.success("Colaborador atualizado");
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Erro ao atualizar"),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    mutation.mutate({
      terapeutaId: colaborador!.terapeutaId,
      tipoContrato,
      valorPorSessao,
      dataPagamento,
      cargaHorariaSemanal: form.get("cargaHoraria") ? Number(form.get("cargaHoraria")) : undefined,
      observacoes: (form.get("observacoes") as string) || undefined,
      dadosBancarios: {
        banco: (form.get("banco") as string) || undefined,
        agencia: (form.get("agencia") as string) || undefined,
        conta: (form.get("conta") as string) || undefined,
        tipoConta,
        pix: (form.get("pix") as string) || undefined,
      },
    });
  }

  if (!colaborador) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar — {colaborador.nome ?? colaborador.terapeutaNome ?? "Colaborador"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Tipo Contrato</Label>
              <Select value={tipoContrato} onValueChange={(v) => v && setTipoContrato(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PJ">PJ</SelectItem>
                  <SelectItem value="CLT">CLT</SelectItem>
                  <SelectItem value="AUTONOMO">Autônomo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Valor/Sessão</Label>
              <MoneyInput value={valorPorSessao} onChange={setValorPorSessao} />
            </div>
            <div className="space-y-1.5">
              <Label>Data Pagamento</Label>
              <Select value={dataPagamento} onValueChange={(v) => v && setDataPagamento(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ULTIMO_DIA_UTIL">Último dia útil</SelectItem>
                  <SelectItem value="DIA_5">Dia 5</SelectItem>
                  <SelectItem value="DIA_7">Dia 7</SelectItem>
                  <SelectItem value="DIA_15">Dia 15</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Carga Horária Semanal</Label>
              <Input type="number" name="cargaHoraria" defaultValue={colaborador.cargaHorariaSemanal || ""} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Observações</Label>
            <Input name="observacoes" defaultValue={colaborador.observacoes || ""} />
          </div>

          <Separator />
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Dados Bancários
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Banco</Label>
              <Input name="banco" defaultValue={colaborador.dadosBancarios?.banco || ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Agência</Label>
              <Input name="agencia" defaultValue={colaborador.dadosBancarios?.agencia || ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Conta</Label>
              <Input name="conta" defaultValue={colaborador.dadosBancarios?.conta || ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo Conta</Label>
              <Select value={tipoConta} onValueChange={(v) => v && setTipoConta(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CORRENTE">Corrente</SelectItem>
                  <SelectItem value="POUPANCA">Poupança</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Chave PIX</Label>
              <Input name="pix" defaultValue={colaborador.dadosBancarios?.pix || ""} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Dialog Demitir ---

function DemitirDialog({ open, onOpenChange, colaborador }: { open: boolean; onOpenChange: (v: boolean) => void; colaborador: Colaborador | null }) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (dataDemissao: string) => rhApi.demitir(colaborador!.id, dataDemissao),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      onOpenChange(false);
      toast.success("Colaborador demitido");
    },
    onError: () => toast.error("Erro ao demitir"),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    mutation.mutate(form.get("dataDemissao") as string);
  }

  if (!colaborador) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-red-600">Demitir Colaborador</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Confirma a demissao de <strong>{colaborador.nome ?? colaborador.terapeutaNome}</strong>?
          O colaborador sera marcado como inativo e nao entrara mais no calculo da folha.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Data da Demissao *</Label>
            <Input type="date" name="dataDemissao" required defaultValue={new Date().toISOString().split("T")[0]} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? "Demitindo..." : "Confirmar Demissao"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Dialog Histórico Salarial ---

function HistoricoDialog({ open, onOpenChange, colaboradorId }: { open: boolean; onOpenChange: (v: boolean) => void; colaboradorId: number | null }) {
  const { data: historico, isLoading } = useQuery({
    queryKey: ["historico-salarial", colaboradorId],
    queryFn: () => rhApi.historicoSalarial(colaboradorId!),
    enabled: open && !!colaboradorId,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Historico Salarial
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : !historico?.length ? (
          <p className="text-sm text-muted-foreground text-center py-8">Nenhuma alteracao salarial registrada</p>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {historico.map((h) => (
              <div key={h.id} className="flex items-center gap-3 rounded-lg border p-3">
                <div className="p-1.5 rounded-md bg-slate-50">
                  <Banknote className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-red-500 line-through font-mono text-xs">{formatMoney(h.valorAnterior)}</span>
                    <span className="text-muted-foreground">→</span>
                    <span className="text-emerald-600 font-mono text-xs font-medium">{formatMoney(h.valorNovo)}</span>
                  </div>
                  {h.motivo && <p className="text-[11px] text-muted-foreground mt-0.5">{h.motivo}</p>}
                </div>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                  {new Date(h.dataAlteracao).toLocaleDateString("pt-BR")}
                </span>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
