"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Users,
  Shield,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { relatoriosApi } from "@/lib/api/relatorios";

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function getDefaultDates() {
  const now = new Date();
  const inicio = new Date(now.getFullYear(), now.getMonth(), 1);
  const fim = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    inicio: inicio.toISOString().split("T")[0],
    fim: fim.toISOString().split("T")[0],
  };
}

function ExportButtons({ tipo, inicio, fim }: { tipo: string; inicio?: string; fim?: string }) {
  function handlePdf() {
    relatoriosApi.downloadPdf(tipo, inicio, fim)
      .then(() => toast.success("PDF gerado"))
      .catch(() => toast.error("Erro ao gerar PDF"));
  }

  function handleExcel() {
    relatoriosApi.downloadExcel(tipo, inicio, fim)
      .then(() => toast.success("Excel gerado"))
      .catch(() => toast.error("Erro ao gerar Excel"));
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={handlePdf}>
        <FileText className="h-3.5 w-3.5 mr-1" />
        PDF
      </Button>
      <Button size="sm" variant="outline" onClick={handleExcel}>
        <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
        Excel
      </Button>
    </div>
  );
}

export default function RelatoriosPage() {
  const defaults = getDefaultDates();
  const [inicio, setInicio] = useState(defaults.inicio);
  const [fim, setFim] = useState(defaults.fim);

  const { data: financeiro, isLoading: loadFin } = useQuery({
    queryKey: ["rel-financeiro", inicio, fim],
    queryFn: () => relatoriosApi.financeiro(inicio, fim),
    enabled: !!inicio && !!fim,
  });

  const { data: terapeutas, isLoading: loadTer } = useQuery({
    queryKey: ["rel-terapeutas", inicio, fim],
    queryFn: () => relatoriosApi.terapeutas(inicio, fim),
    enabled: !!inicio && !!fim,
  });

  const { data: planos, isLoading: loadPla } = useQuery({
    queryKey: ["rel-planos", inicio, fim],
    queryFn: () => relatoriosApi.planos(inicio, fim),
    enabled: !!inicio && !!fim,
  });

  const { data: inadim, isLoading: loadIna } = useQuery({
    queryKey: ["rel-inadimplentes"],
    queryFn: relatoriosApi.inadimplentes,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold">Relatorios</h1>
        <p className="text-sm text-muted-foreground">
          Visualize e exporte relatorios financeiros, de terapeutas, planos e inadimplentes
        </p>
      </div>

      {/* Filtro de periodo */}
      <Card>
        <CardContent className="flex items-end gap-4 p-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Data Inicio</Label>
            <Input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className="w-40" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Data Fim</Label>
            <Input type="date" value={fim} onChange={(e) => setFim(e.target.value)} className="w-40" />
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="financeiro">
        <TabsList>
          <TabsTrigger value="financeiro" className="gap-1.5">
            <DollarSign className="h-3.5 w-3.5" />
            Financeiro
          </TabsTrigger>
          <TabsTrigger value="terapeutas" className="gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Terapeutas
          </TabsTrigger>
          <TabsTrigger value="planos" className="gap-1.5">
            <Shield className="h-3.5 w-3.5" />
            Planos
          </TabsTrigger>
          <TabsTrigger value="inadimplentes" className="gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Inadimplentes
          </TabsTrigger>
        </TabsList>

        {/* Financeiro */}
        <TabsContent value="financeiro" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-4">
              {financeiro && (
                <>
                  <Card className="px-4 py-2">
                    <p className="text-xs text-muted-foreground">Entradas</p>
                    <p className="text-lg font-bold text-green-600">{formatCurrency(financeiro.totalEntradas)}</p>
                  </Card>
                  <Card className="px-4 py-2">
                    <p className="text-xs text-muted-foreground">Saidas</p>
                    <p className="text-lg font-bold text-red-600">{formatCurrency(financeiro.totalSaidas)}</p>
                  </Card>
                  <Card className="px-4 py-2">
                    <p className="text-xs text-muted-foreground">Saldo</p>
                    <p className="text-lg font-bold">{formatCurrency(financeiro.saldo)}</p>
                  </Card>
                </>
              )}
            </div>
            <ExportButtons tipo="financeiro" inicio={inicio} fim={fim} />
          </div>

          {loadFin ? <Skeleton className="h-40 w-full" /> : financeiro?.itens?.length ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Descricao</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {financeiro.itens.map((item: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="text-xs">{item.data}</TableCell>
                      <TableCell className="text-xs">{item.tipo}</TableCell>
                      <TableCell className="text-xs">{item.categoria}</TableCell>
                      <TableCell className="text-xs">{item.descricao}</TableCell>
                      <TableCell className={`text-right text-xs font-medium ${item.tipo === "ENTRADA" ? "text-green-600" : "text-red-600"}`}>
                        {formatCurrency(item.valor)}
                      </TableCell>
                      <TableCell className="text-xs">{item.status}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <DollarSign className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum lancamento no periodo</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Terapeutas */}
        <TabsContent value="terapeutas" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <ExportButtons tipo="terapeutas" inicio={inicio} fim={fim} />
          </div>

          {loadTer ? <Skeleton className="h-40 w-full" /> : terapeutas?.terapeutas?.length ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Terapeuta</TableHead>
                    <TableHead className="text-right">Atendimentos</TableHead>
                    <TableHead className="text-right">Realizados</TableHead>
                    <TableHead className="text-right">Cancelados</TableHead>
                    <TableHead className="text-right">Valor/Sessao</TableHead>
                    <TableHead className="text-right">Total Faturado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {terapeutas.terapeutas.map((t: any) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.nome}</TableCell>
                      <TableCell className="text-right">{t.totalAtendimentos}</TableCell>
                      <TableCell className="text-right text-green-600">{t.realizados}</TableCell>
                      <TableCell className="text-right text-red-600">{t.cancelados}</TableCell>
                      <TableCell className="text-right">{formatCurrency(t.valorPorSessao)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(t.totalFaturado)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Users className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum atendimento no periodo</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Planos */}
        <TabsContent value="planos" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <ExportButtons tipo="planos" inicio={inicio} fim={fim} />
          </div>

          {loadPla ? <Skeleton className="h-40 w-full" /> : planos?.planos?.length ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plano</TableHead>
                    <TableHead className="text-right">Faturado</TableHead>
                    <TableHead className="text-right">Pago</TableHead>
                    <TableHead className="text-right">Glosado</TableHead>
                    <TableHead className="text-right">% Glosa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {planos.planos.map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.nome}</TableCell>
                      <TableCell className="text-right">{formatCurrency(p.totalFaturado)}</TableCell>
                      <TableCell className="text-right text-green-600">{formatCurrency(p.totalPago)}</TableCell>
                      <TableCell className="text-right text-red-600">{formatCurrency(p.totalGlosado)}</TableCell>
                      <TableCell className="text-right">{p.percentualGlosa}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Shield className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum faturamento no periodo</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Inadimplentes */}
        <TabsContent value="inadimplentes" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            {inadim && (
              <div className="flex gap-4">
                <Card className="px-4 py-2">
                  <p className="text-xs text-muted-foreground">Inadimplentes</p>
                  <p className="text-lg font-bold text-red-600">{inadim.totalInadimplentes}</p>
                </Card>
                <Card className="px-4 py-2">
                  <p className="text-xs text-muted-foreground">Valor Total</p>
                  <p className="text-lg font-bold text-red-600">{formatCurrency(inadim.valorTotalDevido)}</p>
                </Card>
              </div>
            )}
            <ExportButtons tipo="inadimplentes" />
          </div>

          {loadIna ? <Skeleton className="h-40 w-full" /> : inadim?.pacientes?.length ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Paciente</TableHead>
                    <TableHead>CPF</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead className="text-right">Atrasados</TableHead>
                    <TableHead className="text-right">Valor Devido</TableHead>
                    <TableHead>Venc. Antigo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inadim.pacientes.map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.nome}</TableCell>
                      <TableCell className="text-xs font-mono">{p.cpf}</TableCell>
                      <TableCell className="text-xs">{p.telefone || "-"}</TableCell>
                      <TableCell className="text-right">{p.lancamentosAtrasados}</TableCell>
                      <TableCell className="text-right text-red-600 font-medium">{formatCurrency(p.valorDevido)}</TableCell>
                      <TableCell className="text-xs">{p.vencimentoMaisAntigo || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <AlertTriangle className="h-10 w-10 mb-2" />
                <p className="text-sm">Nenhum inadimplente encontrado</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
