"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarCheck, CheckCircle2, Clock, Plus } from "lucide-react";
import { ptBR } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { SearchableSelect } from "@/components/searchable-select";
import { atendimentosApi } from "@/lib/api/atendimentos";
import { pacientesApi } from "@/lib/api/pacientes";
import { terapeutasApi } from "@/lib/api/terapeutas";

function formatHora(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function toDateStr(d: Date) {
  return d.toISOString().split("T")[0];
}

function formatDiaSemana(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}

export default function AgendaPage() {
  const queryClient = useQueryClient();
  const [dataSelecionada, setDataSelecionada] = useState(toDateStr(new Date()));
  const [mesCalendario, setMesCalendario] = useState(new Date());
  const [agendarOpen, setAgendarOpen] = useState(false);

  const mesAtual = mesCalendario.getMonth() + 1;
  const anoAtual = mesCalendario.getFullYear();

  const { data: atendimentos, isLoading } = useQuery({
    queryKey: ["agenda", dataSelecionada],
    queryFn: () => atendimentosApi.agendaDia(dataSelecionada),
    refetchInterval: dataSelecionada === toDateStr(new Date()) ? 30000 : false,
  });

  const { data: resumoMes } = useQuery({
    queryKey: ["agenda-resumo", mesAtual, anoAtual],
    queryFn: () => atendimentosApi.resumoMes(mesAtual, anoAtual),
  });

  const diasComConsulta = useMemo(() => {
    if (!resumoMes) return new Set<string>();
    return new Set(resumoMes.map((r) => r.data));
  }, [resumoMes]);

  const confirmarMutation = useMutation({
    mutationFn: atendimentosApi.confirmar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agenda", dataSelecionada] });
      queryClient.invalidateQueries({ queryKey: ["agenda-resumo"] });
      toast.success("Atendimento confirmado");
    },
    onError: () => toast.error("Erro ao confirmar"),
  });

  const realizarMutation = useMutation({
    mutationFn: atendimentosApi.realizar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agenda", dataSelecionada] });
      queryClient.invalidateQueries({ queryKey: ["agenda-resumo"] });
      toast.success("Atendimento marcado como realizado");
    },
    onError: () => toast.error("Erro ao realizar"),
  });

  const total = atendimentos?.length || 0;
  const realizados = atendimentos?.filter((a) => a.status === "REALIZADO").length || 0;
  const pendentes = atendimentos?.filter((a) => a.status === "AGENDADO" || a.status === "CONFIRMADO").length || 0;

  const selectedDate = new Date(dataSelecionada + "T12:00:00");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Agenda</h1>
          <p className="text-sm text-muted-foreground capitalize">{formatDiaSemana(dataSelecionada)}</p>
        </div>
        <Button onClick={() => setAgendarOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          Agendar Consulta
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        {/* Calendario */}
        <Card className="w-fit">
          <CardContent className="p-2">
            <Calendar
              mode="single"
              locale={ptBR}
              selected={selectedDate}
              onSelect={(d) => d && setDataSelecionada(toDateStr(d))}
              onMonthChange={setMesCalendario}
              modifiers={{
                comConsulta: (date) => diasComConsulta.has(toDateStr(date)),
              }}
              modifiersClassNames={{
                comConsulta: "has-consulta",
              }}
            />
            <style>{`
              .has-consulta:not([data-selected=true]) {
                position: relative;
              }
              .has-consulta::after {
                content: '';
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background-color: #ef4444;
              }
            `}</style>
          </CardContent>
        </Card>

        {/* Conteudo do dia */}
        <div className="space-y-4">
          {/* Resumo */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold">{total}</p>
                </div>
                <CalendarCheck className="h-8 w-8 text-primary opacity-40" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Pendentes</p>
                  <p className="text-2xl font-bold">{pendentes}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-500 opacity-40" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Realizados</p>
                  <p className="text-2xl font-bold">{realizados}</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500 opacity-40" />
              </CardContent>
            </Card>
          </div>

          {/* Tabela */}
          {isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : !atendimentos?.length ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <CalendarCheck className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum atendimento agendado para este dia</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Horario</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>Terapeuta</TableHead>
                    <TableHead>Procedimento</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {atendimentos
                    .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime())
                    .map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono">{formatHora(a.dataHora)}</TableCell>
                      <TableCell className="font-medium">{a.pacienteNome}</TableCell>
                      <TableCell>{a.terapeutaNome}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {a.procedimentoDescricao || "-"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge type="atendimento" status={a.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          {a.status === "AGENDADO" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs"
                              onClick={() => confirmarMutation.mutate(a.id)}
                              disabled={confirmarMutation.isPending}
                            >
                              Confirmar
                            </Button>
                          )}
                          {a.status === "CONFIRMADO" && (
                            <Button
                              size="sm"
                              className="text-xs"
                              onClick={() => realizarMutation.mutate(a.id)}
                              disabled={realizarMutation.isPending}
                            >
                              Realizar
                            </Button>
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
      </div>

      {/* Dialog Agendar */}
      <AgendarConsultaDialog
        open={agendarOpen}
        onOpenChange={setAgendarOpen}
        dataInicial={dataSelecionada}
        onAgendado={(data) => {
          setDataSelecionada(data);
          queryClient.invalidateQueries({ queryKey: ["agenda-resumo"] });
        }}
      />
    </div>
  );
}

function AgendarConsultaDialog({
  open,
  onOpenChange,
  dataInicial,
  onAgendado,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  dataInicial: string;
  onAgendado: (data: string) => void;
}) {
  const queryClient = useQueryClient();
  const [pacienteId, setPacienteId] = useState("");
  const [terapeutaId, setTerapeutaId] = useState("");
  const [data, setData] = useState(dataInicial);
  const [hora, setHora] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const { data: pacientes } = useQuery({
    queryKey: ["pacientes"],
    queryFn: () => pacientesApi.listar(),
    enabled: open,
  });

  const { data: terapeutas } = useQuery({
    queryKey: ["terapeutas"],
    queryFn: () => terapeutasApi.listar(),
    enabled: open,
  });

  const criarMutation = useMutation({
    mutationFn: () =>
      atendimentosApi.criar({
        pacienteId: Number(pacienteId),
        terapeutaId: Number(terapeutaId),
        dataHora: `${data}T${hora}:00`,
        observacoes: observacoes || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agenda"] });
      onAgendado(data);
      onOpenChange(false);
      setPacienteId("");
      setTerapeutaId("");
      setData(dataInicial);
      setHora("");
      setObservacoes("");
      toast.success("Consulta agendada com sucesso");
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Erro ao agendar consulta"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agendar Consulta</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Paciente *</Label>
            <SearchableSelect
              options={pacientes?.map((p) => ({ value: String(p.id), label: p.nome, detail: p.cpf })) || []}
              value={pacienteId}
              onValueChange={setPacienteId}
              placeholder="Selecione o paciente..."
              searchPlaceholder="Buscar por nome ou CPF..."
              emptyMessage="Nenhum paciente encontrado"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Terapeuta *</Label>
            <SearchableSelect
              options={terapeutas?.map((t) => ({ value: String(t.id), label: t.nome })) || []}
              value={terapeutaId}
              onValueChange={setTerapeutaId}
              placeholder="Selecione o terapeuta..."
              searchPlaceholder="Buscar por nome..."
              emptyMessage="Nenhum terapeuta encontrado"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Data *</Label>
              <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Horario *</Label>
              <Input type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Observacoes</Label>
            <Input value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Opcional" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            onClick={() => criarMutation.mutate()}
            disabled={criarMutation.isPending || !pacienteId || !terapeutaId || !data || !hora}
          >
            {criarMutation.isPending ? "Agendando..." : "Agendar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
