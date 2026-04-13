"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BookOpen,
  Plus,
  Search,
  FileText,
  CheckCircle2,
  XCircle,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { prontuariosApi } from "@/lib/api/prontuarios";
import { pacientesApi } from "@/lib/api/pacientes";
import { terapeutasApi } from "@/lib/api/terapeutas";
import type { Prontuario, ProntuarioModelo, Evolucao, CampoModelo } from "@/lib/types/prontuario";

function formatDate(date: string | null | undefined) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("pt-BR");
}

function formatDateTime(date: string | null | undefined) {
  if (!date) return "-";
  return new Date(date).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// --- Dialog Abrir Prontuario ---
function AbrirProntuarioDialog({
  open,
  onOpenChange,
  pacienteId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pacienteId: number | null;
}) {
  const queryClient = useQueryClient();
  const [terapeutaId, setTerapeutaId] = useState("");
  const [especialidadeId, setEspecialidadeId] = useState("");
  const [avaliacaoInicial, setAvaliacaoInicial] = useState("");

  const { data: terapeutas } = useQuery({
    queryKey: ["terapeutas"],
    queryFn: terapeutasApi.listar,
    enabled: open,
  });

  const { data: modelos } = useQuery({
    queryKey: ["prontuario-modelos"],
    queryFn: prontuariosApi.listarModelos,
    enabled: open,
  });

  const abrirMutation = useMutation({
    mutationFn: () =>
      prontuariosApi.abrir({
        pacienteId: pacienteId!,
        terapeutaId: Number(terapeutaId),
        especialidadeId: Number(especialidadeId),
        avaliacaoInicial: avaliacaoInicial || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prontuarios"] });
      onOpenChange(false);
      setTerapeutaId("");
      setEspecialidadeId("");
      setAvaliacaoInicial("");
      toast.success("Prontuario aberto com sucesso");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Erro ao abrir prontuario");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Abrir Prontuario
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Terapeuta *</Label>
            <Select value={terapeutaId} onValueChange={(v) => v && setTerapeutaId(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o terapeuta" />
              </SelectTrigger>
              <SelectContent>
                {terapeutas?.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Especialidade *</Label>
            <Select value={especialidadeId} onValueChange={(v) => v && setEspecialidadeId(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a especialidade" />
              </SelectTrigger>
              <SelectContent>
                {modelos?.map((m) => (
                  <SelectItem key={m.especialidadeId} value={String(m.especialidadeId)}>
                    {m.especialidadeNome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Avaliacao Inicial</Label>
            <Textarea
              value={avaliacaoInicial}
              onChange={(e) => setAvaliacaoInicial(e.target.value)}
              placeholder="Descricao da avaliacao inicial do paciente..."
              rows={4}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => abrirMutation.mutate()}
            disabled={abrirMutation.isPending || !terapeutaId || !especialidadeId}
          >
            {abrirMutation.isPending ? "Abrindo..." : "Abrir Prontuario"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// --- Formulario dinamico baseado no modelo ---
function CampoDinamico({
  campo,
  value,
  onChange,
}: {
  campo: CampoModelo;
  value: string;
  onChange: (value: string) => void;
}) {
  switch (campo.tipo) {
    case "TEXTAREA":
      return (
        <div className="space-y-1.5">
          <Label>{campo.label} {campo.obrigatorio && "*"}</Label>
          <Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} />
        </div>
      );
    case "NUMERO":
      return (
        <div className="space-y-1.5">
          <Label>{campo.label} {campo.obrigatorio && "*"}</Label>
          <Input type="number" value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
    case "CHECKBOX":
      return (
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value === "true"}
            onChange={(e) => onChange(String(e.target.checked))}
            className="h-4 w-4"
          />
          <Label>{campo.label}</Label>
        </div>
      );
    case "SELECT":
      return (
        <div className="space-y-1.5">
          <Label>{campo.label} {campo.obrigatorio && "*"}</Label>
          <Select value={value} onValueChange={(v) => v && onChange(v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              {campo.opcoes?.split(",").map((op) => (
                <SelectItem key={op.trim()} value={op.trim()}>
                  {op.trim()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );
    case "DATA":
      return (
        <div className="space-y-1.5">
          <Label>{campo.label} {campo.obrigatorio && "*"}</Label>
          <Input type="date" value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
    default: // TEXTO, FOTO
      return (
        <div className="space-y-1.5">
          <Label>{campo.label} {campo.obrigatorio && "*"}</Label>
          <Input value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
  }
}

// --- Dialog Registrar Evolucao ---
function EvolucaoDialog({
  open,
  onOpenChange,
  prontuario,
  modelo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prontuario: Prontuario | null;
  modelo: ProntuarioModelo | null;
}) {
  const queryClient = useQueryClient();
  const [descricao, setDescricao] = useState("");
  const [camposValues, setCamposValues] = useState<Record<string, string>>({});

  const evolucaoMutation = useMutation({
    mutationFn: () => {
      const dadosEspecificos = Object.keys(camposValues).length > 0
        ? JSON.stringify(camposValues)
        : undefined;
      return prontuariosApi.registrarEvolucao(prontuario!.id, {
        descricao: descricao || undefined,
        dadosEspecificos,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evolucoes", prontuario?.id] });
      queryClient.invalidateQueries({ queryKey: ["prontuarios"] });
      onOpenChange(false);
      setDescricao("");
      setCamposValues({});
      toast.success("Evolucao registrada");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Erro ao registrar evolucao");
    },
  });

  function updateCampo(nome: string, value: string) {
    setCamposValues((prev) => ({ ...prev, [nome]: value }));
  }

  if (!prontuario) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Registrar Evolucao
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/20 p-3">
            <p className="text-sm font-medium">{prontuario.pacienteNome}</p>
            <p className="text-xs text-muted-foreground">
              {prontuario.especialidadeNome} — {prontuario.terapeutaNome}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>Descricao geral</Label>
            <Textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descreva a evolucao da sessao..."
              rows={3}
            />
          </div>

          {modelo && modelo.campos.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-muted-foreground">
                Campos da especialidade ({modelo.especialidadeNome})
              </p>
              {modelo.campos.map((campo) => (
                <CampoDinamico
                  key={campo.id}
                  campo={campo}
                  value={camposValues[campo.nome] || ""}
                  onChange={(v) => updateCampo(campo.nome, v)}
                />
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => evolucaoMutation.mutate()}
            disabled={evolucaoMutation.isPending}
          >
            {evolucaoMutation.isPending ? "Salvando..." : "Registrar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// --- Timeline de Evolucoes ---
function TimelineEvolucoes({ prontuarioId, modelo }: { prontuarioId: number; modelo: ProntuarioModelo | null }) {
  const { data: evolucoes, isLoading } = useQuery({
    queryKey: ["evolucoes", prontuarioId],
    queryFn: () => prontuariosApi.listarEvolucoes(prontuarioId),
  });

  if (isLoading) return <Skeleton className="h-32 w-full" />;

  if (!evolucoes?.length) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
        <FileText className="h-8 w-8 mb-2" />
        <p className="text-sm">Nenhuma evolucao registrada</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {evolucoes.map((ev, idx) => {
        let dados: Record<string, string> | null = null;
        try {
          if (ev.dadosEspecificos) dados = JSON.parse(ev.dadosEspecificos);
        } catch {}

        return (
          <div key={ev.id} className="relative pl-6 pb-4">
            {/* Linha vertical */}
            {idx < evolucoes.length - 1 && (
              <div className="absolute left-[9px] top-6 bottom-0 w-px bg-border" />
            )}
            {/* Ponto */}
            <div className="absolute left-0 top-1.5 h-[18px] w-[18px] rounded-full border-2 border-primary bg-background" />

            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(ev.dataRegistro)}
                </p>
                {ev.atendimentoId && (
                  <Badge variant="outline" className="text-[10px]">
                    Atendimento #{ev.atendimentoId}
                  </Badge>
                )}
              </div>

              {ev.descricao && (
                <p className="text-sm">{ev.descricao}</p>
              )}

              {dados && Object.keys(dados).length > 0 && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {Object.entries(dados).map(([key, val]) => {
                    const campo = modelo?.campos.find((c) => c.nome === key);
                    return (
                      <div key={key} className="text-xs">
                        <span className="text-muted-foreground">
                          {campo?.label || key}:
                        </span>{" "}
                        <span className="font-medium">{val}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// --- Detalhe do Prontuario ---
function ProntuarioDetalhe({
  prontuario,
  onVoltar,
}: {
  prontuario: Prontuario;
  onVoltar: () => void;
}) {
  const queryClient = useQueryClient();
  const [evolucaoOpen, setEvolucaoOpen] = useState(false);

  const { data: modelo } = useQuery({
    queryKey: ["prontuario-modelo", prontuario.especialidadeId],
    queryFn: () => prontuariosApi.buscarModeloPorEspecialidade(prontuario.especialidadeId),
  });

  const fecharMutation = useMutation({
    mutationFn: (status: "ALTA" | "ENCERRADO") =>
      prontuariosApi.fechar(prontuario.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prontuarios"] });
      onVoltar();
      toast.success("Prontuario fechado");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Erro ao fechar prontuario");
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onVoltar}>
            &larr; Voltar
          </Button>
          <div>
            <h2 className="text-lg font-semibold">{prontuario.pacienteNome}</h2>
            <p className="text-sm text-muted-foreground">
              {prontuario.especialidadeNome} — {prontuario.terapeutaNome}
            </p>
          </div>
          <StatusBadge type="prontuario" status={prontuario.status} />
        </div>

        <div className="flex gap-2">
          {prontuario.status === "ABERTO" && (
            <>
              <Button onClick={() => setEvolucaoOpen(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Nova Evolucao
              </Button>
              <Button
                variant="outline"
                onClick={() => fecharMutation.mutate("ALTA")}
                disabled={fecharMutation.isPending}
              >
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Alta
              </Button>
              <Button
                variant="outline"
                onClick={() => fecharMutation.mutate("ENCERRADO")}
                disabled={fecharMutation.isPending}
              >
                <XCircle className="h-4 w-4 mr-1" />
                Encerrar
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Info cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Aberto em</p>
            <p className="text-sm font-medium">{formatDate(prontuario.createdAt)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total de Evolucoes</p>
            <p className="text-2xl font-bold">{prontuario.totalEvolucoes}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Modelo</p>
            <p className="text-sm font-medium">{modelo?.nome || "Sem modelo"}</p>
          </CardContent>
        </Card>
      </div>

      {/* Avaliacao inicial */}
      {prontuario.avaliacaoInicial && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Avaliacao Inicial</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{prontuario.avaliacaoInicial}</p>
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Evolucoes</CardTitle>
        </CardHeader>
        <CardContent>
          <TimelineEvolucoes prontuarioId={prontuario.id} modelo={modelo || null} />
        </CardContent>
      </Card>

      {/* Dialog Evolucao */}
      <EvolucaoDialog
        open={evolucaoOpen}
        onOpenChange={setEvolucaoOpen}
        prontuario={prontuario}
        modelo={modelo || null}
      />
    </div>
  );
}

// --- Pagina Principal ---
export default function ProntuariosPage() {
  const [busca, setBusca] = useState("");
  const [pacienteSelecionado, setPacienteSelecionado] = useState<number | null>(null);
  const [prontuarioDetalhe, setProntuarioDetalhe] = useState<Prontuario | null>(null);
  const [abrirDialogOpen, setAbrirDialogOpen] = useState(false);

  const { data: pacientes, isLoading: loadingPacientes } = useQuery({
    queryKey: ["pacientes", busca],
    queryFn: () => pacientesApi.listar(busca || undefined),
  });

  const { data: prontuarios, isLoading: loadingProntuarios } = useQuery({
    queryKey: ["prontuarios", pacienteSelecionado],
    queryFn: () => prontuariosApi.listarPorPaciente(pacienteSelecionado!),
    enabled: !!pacienteSelecionado,
  });

  // Se tiver prontuario selecionado, mostra detalhe
  if (prontuarioDetalhe) {
    return (
      <ProntuarioDetalhe
        prontuario={prontuarioDetalhe}
        onVoltar={() => setProntuarioDetalhe(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold">Prontuarios Eletronicos</h1>
        <p className="text-sm text-muted-foreground">
          Busque um paciente para ver ou abrir prontuarios
        </p>
      </div>

      {/* Busca de paciente */}
      <div className="flex gap-3 items-end">
        <div className="flex-1 space-y-1.5">
          <Label>Buscar Paciente</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Digite o nome do paciente..."
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {/* Lista de pacientes (quando nao selecionou) */}
      {!pacienteSelecionado && (
        <>
          {loadingPacientes ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !pacientes?.length ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Search className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum paciente encontrado</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {pacientes.map((p) => (
                <Card
                  key={p.id}
                  className="cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => setPacienteSelecionado(p.id)}
                >
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{p.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        CPF: {p.cpf} | Tel: {p.telefone}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Prontuarios do paciente selecionado */}
      {pacienteSelecionado && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPacienteSelecionado(null)}
              >
                &larr; Voltar
              </Button>
              <h2 className="text-base font-medium">
                Prontuarios do paciente
              </h2>
            </div>
            <Button onClick={() => setAbrirDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Abrir Prontuario
            </Button>
          </div>

          {loadingProntuarios ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : !prontuarios?.length ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <BookOpen className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum prontuario encontrado</p>
                <p className="text-xs">Clique em "Abrir Prontuario" para criar um novo</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {prontuarios.map((p) => (
                <Card
                  key={p.id}
                  className="cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => setProntuarioDetalhe(p)}
                >
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-primary" />
                        <span className="font-medium text-sm">
                          {p.especialidadeNome}
                        </span>
                      </div>
                      <StatusBadge type="prontuario" status={p.status} />
                    </div>

                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p>Terapeuta: {p.terapeutaNome}</p>
                      <p>Aberto em: {formatDate(p.createdAt)}</p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <FileText className="h-3 w-3" />
                        {p.totalEvolucoes} evolucao(oes)
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Dialog Abrir */}
          <AbrirProntuarioDialog
            open={abrirDialogOpen}
            onOpenChange={setAbrirDialogOpen}
            pacienteId={pacienteSelecionado}
          />
        </>
      )}
    </div>
  );
}
