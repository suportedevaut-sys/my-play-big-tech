"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  FileText,
  Download,
  Send,
  CreditCard,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { MoneyInput } from "@/components/money-input";
import { tissApi } from "@/lib/api/tiss";
import { planosApi } from "@/lib/api/planos";
import type { GuiaTISS, LoteTISS, FaturamentoPlano } from "@/lib/types/tiss";

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(date: string | null | undefined) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("pt-BR");
}

// Dialog para gerar lote
function GerarLoteDialog({
  open,
  onOpenChange,
  planos,
  onLoteGerado,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planos: { id: number; nome: string }[];
  onLoteGerado?: (planoId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [planoId, setPlanoId] = useState("");
  const [competencia, setCompetencia] = useState("");

  const gerarMutation = useMutation({
    mutationFn: () => tissApi.gerarLote(Number(planoId), competencia),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guias-pendentes"] });
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
      queryClient.invalidateQueries({ queryKey: ["faturamentos"] });
      onLoteGerado?.(planoId);
      onOpenChange(false);
      setPlanoId("");
      setCompetencia("");
      toast.success("Lote gerado com sucesso");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Erro ao gerar lote");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Gerar Lote TISS
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Plano de Saude *</Label>
            <Select value={planoId} onValueChange={(v) => v && setPlanoId(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o plano..." />
              </SelectTrigger>
              <SelectContent>
                {planos.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Competencia * (YYYY-MM)</Label>
            <Input
              placeholder="2026-04"
              value={competencia}
              onChange={(e) => setCompetencia(e.target.value)}
              maxLength={7}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => gerarMutation.mutate()}
            disabled={gerarMutation.isPending || !planoId || !competencia}
          >
            {gerarMutation.isPending ? "Gerando..." : "Gerar Lote"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Dialog para importar retorno
function RetornoDialog({
  faturamento,
  open,
  onOpenChange,
}: {
  faturamento: FaturamentoPlano | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [totalPago, setTotalPago] = useState(0);
  const [totalGlosado, setTotalGlosado] = useState(0);

  const retornoMutation = useMutation({
    mutationFn: () =>
      tissApi.importarRetorno(faturamento!.id, { totalPago, totalGlosado }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faturamentos"] });
      onOpenChange(false);
      setTotalPago(0);
      setTotalGlosado(0);
      toast.success("Retorno importado com sucesso");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Erro ao importar retorno");
    },
  });

  if (!faturamento) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Importar Retorno
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/20 p-3 space-y-1">
          <p className="text-sm font-medium">{faturamento.planoNome}</p>
          <p className="text-xs text-muted-foreground">
            Competencia: {faturamento.competencia} | Faturado: {formatCurrency(faturamento.totalFaturado)}
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Total Pago *</Label>
            <MoneyInput value={totalPago} onChange={setTotalPago} />
          </div>
          <div className="space-y-1.5">
            <Label>Total Glosado</Label>
            <MoneyInput value={totalGlosado} onChange={setTotalGlosado} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => retornoMutation.mutate()}
            disabled={retornoMutation.isPending || totalPago <= 0}
          >
            {retornoMutation.isPending ? "Processando..." : "Importar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function FaturamentoPage() {
  const [gerarLoteOpen, setGerarLoteOpen] = useState(false);
  const [retornoFaturamento, setRetornoFaturamento] = useState<FaturamentoPlano | null>(null);
  const [retornoOpen, setRetornoOpen] = useState(false);
  const [planoSelecionado, setPlanoSelecionado] = useState<string>("");
  const [tabAtiva, setTabAtiva] = useState("guias");

  const { data: planos } = useQuery({
    queryKey: ["planos"],
    queryFn: planosApi.listar,
  });

  const { data: guiasPendentes, isLoading: loadingGuias } = useQuery({
    queryKey: ["guias-pendentes"],
    queryFn: tissApi.guiasPendentes,
  });

  const planoIdNum = planoSelecionado ? Number(planoSelecionado) : null;

  const { data: lotes, isLoading: loadingLotes } = useQuery({
    queryKey: ["lotes", planoIdNum],
    queryFn: () => tissApi.lotesPorPlano(planoIdNum!),
    enabled: !!planoIdNum,
  });

  const { data: faturamentos, isLoading: loadingFaturamentos } = useQuery({
    queryKey: ["faturamentos", planoIdNum],
    queryFn: () => tissApi.faturamentosPorPlano(planoIdNum!),
    enabled: !!planoIdNum,
  });

  function handleDownloadXml(loteId: number) {
    tissApi.downloadXml(loteId).then((xml) => {
      const blob = new Blob([xml], { type: "application/xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lote-${loteId}.xml`;
      a.click();
      URL.revokeObjectURL(url);
    }).catch(() => toast.error("Erro ao baixar XML"));
  }

  function abrirRetorno(fat: FaturamentoPlano) {
    setRetornoFaturamento(fat);
    setRetornoOpen(true);
  }

  const planosAtivos = planos?.filter((p) => p.ativo) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Faturamento TISS</h1>
          <p className="text-sm text-muted-foreground">
            Geracao de lotes, envio XML e controle de pagamentos dos planos
          </p>
        </div>
        <Button onClick={() => setGerarLoteOpen(true)}>
          <Send className="h-4 w-4 mr-2" />
          Gerar Lote
        </Button>
      </div>

      {/* Filtro por plano */}
      <div className="flex items-center gap-3">
        <Label className="text-sm">Filtrar por plano:</Label>
        <Select value={planoSelecionado} onValueChange={(v) => v && setPlanoSelecionado(v)}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Selecione um plano..." />
          </SelectTrigger>
          <SelectContent>
            {planosAtivos.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>
                {p.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs value={tabAtiva} onValueChange={setTabAtiva}>
        <TabsList>
          <TabsTrigger value="guias" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Guias Pendentes
            {guiasPendentes?.length ? (
              <Badge variant="secondary" className="ml-1 text-[10px]">
                {guiasPendentes.length}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="lotes" className="gap-1.5">
            <Send className="h-3.5 w-3.5" />
            Lotes
          </TabsTrigger>
          <TabsTrigger value="faturamentos" className="gap-1.5">
            <CreditCard className="h-3.5 w-3.5" />
            Faturamentos
          </TabsTrigger>
        </TabsList>

        {/* Guias Pendentes */}
        <TabsContent value="guias" className="mt-4">
          {loadingGuias ? (
            <Skeleton className="h-40 w-full" />
          ) : !guiasPendentes?.length ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <CheckCircle2 className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhuma guia pendente de faturamento</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Guia</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>Plano</TableHead>
                    <TableHead>Procedimento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {guiasPendentes.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell className="font-mono text-xs">{g.numeroGuia}</TableCell>
                      <TableCell>{g.pacienteNome}</TableCell>
                      <TableCell>{g.planoNome}</TableCell>
                      <TableCell className="text-xs">{g.procedimentoDescricao}</TableCell>
                      <TableCell className="text-right">{formatCurrency(g.valorInformado)}</TableCell>
                      <TableCell>
                        <StatusBadge type="guia" status={g.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        {/* Lotes */}
        <TabsContent value="lotes" className="mt-4">
          {!planoIdNum ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FileText className="h-10 w-10 mb-2" />
                <p className="text-sm">Selecione um plano para ver os lotes</p>
              </CardContent>
            </Card>
          ) : loadingLotes ? (
            <Skeleton className="h-40 w-full" />
          ) : !lotes?.length ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FileText className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum lote encontrado para este plano</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lote</TableHead>
                    <TableHead>Competencia</TableHead>
                    <TableHead>Guias</TableHead>
                    <TableHead>Envio</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lotes.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-mono text-xs">{l.numeroLote}</TableCell>
                      <TableCell>{l.competencia}</TableCell>
                      <TableCell>{l.totalGuias}</TableCell>
                      <TableCell>{formatDate(l.dataEnvio)}</TableCell>
                      <TableCell>
                        <StatusBadge type="lote" status={l.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => handleDownloadXml(l.id)}
                        >
                          <Download className="h-3 w-3 mr-1" />
                          XML
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        {/* Faturamentos */}
        <TabsContent value="faturamentos" className="mt-4">
          {!planoIdNum ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <CreditCard className="h-10 w-10 mb-2" />
                <p className="text-sm">Selecione um plano para ver os faturamentos</p>
              </CardContent>
            </Card>
          ) : loadingFaturamentos ? (
            <Skeleton className="h-40 w-full" />
          ) : !faturamentos?.length ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <CreditCard className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum faturamento encontrado</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Competencia</TableHead>
                    <TableHead className="text-right">Faturado</TableHead>
                    <TableHead className="text-right">Pago</TableHead>
                    <TableHead className="text-right">Glosado</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Pagamento</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {faturamentos.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell className="font-medium">{f.competencia}</TableCell>
                      <TableCell className="text-right">{formatCurrency(f.totalFaturado)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(f.totalPago)}</TableCell>
                      <TableCell className="text-right text-red-600">
                        {formatCurrency(f.totalGlosado)}
                      </TableCell>
                      <TableCell>{formatDate(f.dataVencimento)}</TableCell>
                      <TableCell>{formatDate(f.dataPagamento)}</TableCell>
                      <TableCell>
                        <StatusBadge type="faturamento" status={f.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {(f.status === "ENVIADO" || f.status === "ATRASADO") && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs"
                            onClick={() => abrirRetorno(f)}
                          >
                            <CreditCard className="h-3 w-3 mr-1" />
                            Retorno
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <GerarLoteDialog
        open={gerarLoteOpen}
        onOpenChange={setGerarLoteOpen}
        planos={planosAtivos}
        onLoteGerado={(pid) => {
          setPlanoSelecionado(pid);
          setTabAtiva("lotes");
        }}
      />
      <RetornoDialog
        faturamento={retornoFaturamento}
        open={retornoOpen}
        onOpenChange={setRetornoOpen}
      />
    </div>
  );
}
