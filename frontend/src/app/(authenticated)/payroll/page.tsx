"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Wallet, Calculator, CheckCircle2, CreditCard, Printer, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import api from "@/lib/api/client";
import { rhApi } from "@/lib/api/rh";

interface Folha {
  id: number;
  colaboradorId: number;
  terapeutaId: number | null;
  terapeutaNome: string | null;
  nome: string | null;
  cargo: string | null;
  setor: string | null;
  tipoContrato: string;
  pix: string | null;
  competencia: string;
  totalAtendimentos: number;
  valorPorSessao: number | null;
  salarioFixo: number | null;
  valorBruto: number;
  descontoInss: number;
  descontoIrrf: number;
  totalAdiantamentos: number;
  outrosDescontos: number;
  valorLiquido: number;
  dataPagamento: string | null;
  status: string;
  calculadoEm: string | null;
}

interface LinhaFolha {
  colaboradorId: number;
  nome: string;
  cpf: string | null;
  setor: string | null;
  tipoContrato: string;
  cargo: string | null;
  salarioFixo: number | null;
  valorPorSessao: number | null;
  folha: Folha | null;
}

const SETOR_LABEL: Record<string, string> = {
  TERAPIA: "Terapia",
  RECEPCAO: "Recepção",
  ADMINISTRATIVO: "Administrativo",
  FINANCEIRO: "Financeiro",
  SERVICOS_GERAIS: "Serviços Gerais",
  OUTROS: "Outros",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(date: string | null) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("pt-BR");
}

function gerarCompetencias(): string[] {
  const hoje = new Date();
  const competencias: string[] = [];
  for (let i = 1; i <= 12; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    competencias.push(`${d.getFullYear()}-${mes}`);
  }
  return competencias;
}

function formatCompetencia(comp: string) {
  const [ano, mes] = comp.split("-");
  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${meses[Number(mes) - 1]}/${ano}`;
}

function exportarCSV(linhas: LinhaFolha[], competencia: string) {
  const sep = ",";
  const header = [
    "Codigo", "Nome", "CPF", "Cargo", "Setor", "Contrato",
    "Salario Base", "Qtd Atendimentos", "Valor Sessao",
    "Bruto", "INSS", "IRRF", "Adiantamentos", "Outros Descontos", "Liquido",
    "Base INSS", "Base FGTS", "FGTS do Mes 8%", "Base IRRF", "Faixa IRRF",
    "Status", "Data Pagamento", "Competencia",
  ].join(sep);

  const fmt = (v: number | null | undefined) => v != null ? v.toFixed(2) : "0.00";

  const rows = linhas.map((l) => {
    const f = l.folha;
    const bruto = f?.valorBruto ?? 0;
    const inss = f?.descontoInss ?? 0;
    const baseIrrf = bruto - inss;
    let faixaIrrf = 0;
    if (baseIrrf > 4664.68) faixaIrrf = 5;
    else if (baseIrrf > 3751.05) faixaIrrf = 4;
    else if (baseIrrf > 2826.65) faixaIrrf = 3;
    else if (baseIrrf > 2259.20) faixaIrrf = 2;
    else faixaIrrf = 1;

    return [
      String(l.colaboradorId).padStart(4, "0"),
      `"${l.nome}"`,
      `"${l.cpf ?? ""}"`,
      `"${l.cargo ?? ""}"`,
      `"${l.setor ? (SETOR_LABEL[l.setor] ?? l.setor) : ""}"`,
      l.tipoContrato,
      fmt(l.salarioFixo),
      f?.totalAtendimentos ?? 0,
      fmt(l.valorPorSessao),
      fmt(f?.valorBruto),
      fmt(f?.descontoInss),
      fmt(f?.descontoIrrf),
      fmt(f?.totalAdiantamentos),
      fmt(f?.outrosDescontos),
      fmt(f?.valorLiquido),
      fmt(bruto),
      fmt(bruto),
      fmt(bruto * 0.08),
      fmt(baseIrrf),
      faixaIrrf,
      f?.status ?? "PENDENTE",
      f?.dataPagamento ?? "",
      competencia,
    ].join(sep);
  });

  const bom = "\uFEFF";
  const csv = bom + [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `folha-pagamento-${competencia}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function imprimirContracheque(l: LinhaFolha) {
  const f = l.folha;
  if (!f) return;
  const fmtNum = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const comp = f.competencia.split("-");
  const meses = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const mesRef = `${meses[Number(comp[1]) - 1]}-${comp[0].slice(2)}`;

  const totalDescontos = f.descontoInss + f.descontoIrrf + f.totalAdiantamentos + f.outrosDescontos;
  const baseInss = f.valorBruto;
  const baseFgts = f.valorBruto;
  const fgtsMes = f.valorBruto * 0.08;
  const baseIrrf = f.valorBruto - f.descontoInss;

  // Determinar faixa IRRF
  let faixaIrrf = 0;
  if (baseIrrf > 4664.68) faixaIrrf = 5;
  else if (baseIrrf > 3751.05) faixaIrrf = 4;
  else if (baseIrrf > 2826.65) faixaIrrf = 3;
  else if (baseIrrf > 2259.20) faixaIrrf = 2;
  else faixaIrrf = 1;

  // Percentual INSS efetivo
  const pctInss = f.descontoInss > 0 ? ((f.descontoInss / f.valorBruto) * 100).toFixed(2) + "%" : "";
  // Percentual IRRF
  const aliqIrrf = [0, 0, 7.5, 15, 22.5, 27.5];
  const pctIrrf = f.descontoIrrf > 0 ? aliqIrrf[faixaIrrf].toFixed(2) + "%" : "";

  // Linhas de proventos/descontos
  let linhas = "";
  let cod = 1;

  if (l.salarioFixo) {
    linhas += `<tr><td class="cod">${String(cod++).padStart(3,"0")}</td><td>SALÁRIO BASE</td><td class="ref">220:00</td><td class="val">${fmtNum(l.salarioFixo)}</td><td class="val"></td></tr>`;
  }
  if (f.totalAtendimentos > 0) {
    linhas += `<tr><td class="cod">${String(cod++).padStart(3,"0")}</td><td>PRODUÇÃO (${f.totalAtendimentos} ATEND. × R$ ${fmtNum(f.valorPorSessao ?? 0)})</td><td class="ref">${f.totalAtendimentos}</td><td class="val">${fmtNum(f.valorBruto)}</td><td class="val"></td></tr>`;
  }
  if (!l.salarioFixo && f.totalAtendimentos === 0) {
    linhas += `<tr><td class="cod">${String(cod++).padStart(3,"0")}</td><td>REMUNERAÇÃO</td><td class="ref"></td><td class="val">${fmtNum(f.valorBruto)}</td><td class="val"></td></tr>`;
  }
  if (f.descontoInss > 0) {
    linhas += `<tr><td class="cod">${String(cod++).padStart(3,"0")}</td><td>INSS</td><td class="ref">${pctInss}</td><td class="val"></td><td class="val">${fmtNum(f.descontoInss)}</td></tr>`;
  }
  if (f.descontoIrrf > 0) {
    linhas += `<tr><td class="cod">${String(cod++).padStart(3,"0")}</td><td>IRRF</td><td class="ref">${pctIrrf}</td><td class="val"></td><td class="val">${fmtNum(f.descontoIrrf)}</td></tr>`;
  }
  if (f.totalAdiantamentos > 0) {
    linhas += `<tr><td class="cod">${String(cod++).padStart(3,"0")}</td><td>ADIANTAMENTO SALARIAL</td><td class="ref"></td><td class="val"></td><td class="val">${fmtNum(f.totalAdiantamentos)}</td></tr>`;
  }
  if (f.outrosDescontos > 0) {
    linhas += `<tr><td class="cod">${String(cod++).padStart(3,"0")}</td><td>OUTROS DESCONTOS</td><td class="ref"></td><td class="val"></td><td class="val">${fmtNum(f.outrosDescontos)}</td></tr>`;
  }

  // Preencher linhas vazias pra manter altura mínima
  const minLinhas = 8;
  for (let i = cod - 1; i < minLinhas; i++) {
    linhas += `<tr><td class="cod"></td><td></td><td class="ref"></td><td class="val"></td><td class="val"></td></tr>`;
  }

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Recibo de Pagamento - ${l.nome}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10px; color: #000; padding: 15px; }
  .recibo { border: 2px solid #000; max-width: 750px; margin: 0 auto; }

  .emp-header { border-bottom: 2px solid #000; padding: 0; display: grid; grid-template-columns: 1fr auto; }
  .emp-info { padding: 6px 10px; }
  .emp-info td { padding: 1px 0; font-size: 9px; }
  .emp-info .label { font-weight: bold; width: 70px; }
  .emp-title { font-size: 15px; font-weight: bold; text-align: right; padding: 6px 10px; }
  .emp-subtitle { font-size: 8px; color: #666; text-align: right; }
  .emp-mes { font-size: 14px; font-weight: bold; text-align: right; padding-top: 4px; }

  .func-row { border-bottom: 2px solid #000; padding: 5px 10px; font-size: 10px; font-weight: bold; }
  .func-row span { font-weight: normal; margin-left: 20px; }

  table.itens { width: 100%; border-collapse: collapse; }
  table.itens th { background: #f0f0f0; border-bottom: 1px solid #000; border-top: 1px solid #000; padding: 4px 8px; font-size: 9px; text-transform: uppercase; }
  table.itens th.right { text-align: right; }
  table.itens th.center { text-align: center; }
  table.itens td { padding: 3px 8px; border-bottom: 1px solid #ddd; font-size: 10px; height: 20px; }
  table.itens td.cod { width: 40px; text-align: center; color: #666; }
  table.itens td.ref { width: 80px; text-align: center; }
  table.itens td.val { width: 100px; text-align: right; font-family: 'Courier New', monospace; font-size: 10px; }

  .totais-row { border-top: 2px solid #000; display: grid; grid-template-columns: 1fr 1fr 1fr; }
  .totais-row > div { padding: 5px 8px; border-right: 1px solid #000; text-align: right; }
  .totais-row > div:last-child { border-right: none; }
  .totais-row .tot-label { font-size: 8px; font-style: italic; }
  .totais-row .tot-val { font-size: 13px; font-weight: bold; font-family: 'Courier New', monospace; }
  .liquido { background: #f5f5f5; }
  .liquido .tot-label { font-size: 9px; font-weight: bold; }
  .liquido .tot-val { font-size: 15px; }

  .bases { border-top: 2px solid #000; display: grid; grid-template-columns: repeat(6, 1fr); }
  .bases > div { padding: 4px 6px; border-right: 1px solid #999; text-align: center; }
  .bases > div:last-child { border-right: none; }
  .bases .b-label { font-size: 7px; color: #666; text-transform: uppercase; }
  .bases .b-val { font-size: 10px; font-weight: bold; font-family: 'Courier New', monospace; margin-top: 1px; }

  .assinaturas { border-top: 1px solid #000; padding: 30px 20px 10px; display: flex; justify-content: space-between; }
  .assinaturas > div { border-top: 1px solid #000; width: 250px; text-align: center; padding-top: 3px; font-size: 8px; color: #666; }

  @media print {
    body { padding: 0; }
    .recibo { border: 1px solid #000; }
    @page { margin: 10mm; }
  }
</style>
</head><body>
<div class="recibo">

  <div class="emp-header">
    <div class="emp-info">
      <table>
        <tr><td class="label">EMPREGADOR</td><td></td></tr>
        <tr><td class="label">Nome</td><td>Clínica Acqua Desenvolver</td></tr>
        <tr><td class="label">Endereço</td><td></td></tr>
        <tr><td class="label">CNPJ</td><td></td></tr>
      </table>
    </div>
    <div style="padding: 6px 10px; text-align: right;">
      <div class="emp-title">Recibo de Pagamento de Salário</div>
      <div class="emp-subtitle">Referente ao Mês / Ano</div>
      <div class="emp-mes">${mesRef}</div>
    </div>
  </div>

  <div class="func-row">
    CÓDIGO <strong>${String(f.colaboradorId).padStart(4,"0")}</strong>
    <span>NOME DO FUNCIONÁRIO <strong>${l.nome.toUpperCase()}</strong></span>
    <span>FUNÇÃO <strong>${(l.cargo ?? "").toUpperCase()}</strong></span>
  </div>

  <table class="itens">
    <thead>
      <tr>
        <th>Cód.</th>
        <th>Descrição</th>
        <th class="center">Referência</th>
        <th class="right">Proventos</th>
        <th class="right">Descontos</th>
      </tr>
    </thead>
    <tbody>
      ${linhas}
    </tbody>
  </table>

  <div class="totais-row">
    <div>
      <div class="tot-label">Total dos Vencimentos</div>
      <div class="tot-val">${fmtNum(f.valorBruto)}</div>
    </div>
    <div>
      <div class="tot-label">Total dos Descontos</div>
      <div class="tot-val">${fmtNum(totalDescontos)}</div>
    </div>
    <div class="liquido">
      <div class="tot-label">Líquido a Receber ></div>
      <div class="tot-val">${fmtNum(f.valorLiquido)}</div>
    </div>
  </div>

  <div class="bases">
    <div>
      <div class="b-label">Salário Base</div>
      <div class="b-val">${fmtNum(l.salarioFixo ?? f.valorBruto)}</div>
    </div>
    <div>
      <div class="b-label">Base Cálc. INSS</div>
      <div class="b-val">${fmtNum(baseInss)}</div>
    </div>
    <div>
      <div class="b-label">Base Cálc. FGTS</div>
      <div class="b-val">${fmtNum(baseFgts)}</div>
    </div>
    <div>
      <div class="b-label">FGTS do Mês</div>
      <div class="b-val">${fmtNum(fgtsMes)}</div>
    </div>
    <div>
      <div class="b-label">Base Cálc. IRRF</div>
      <div class="b-val">${fmtNum(baseIrrf)}</div>
    </div>
    <div>
      <div class="b-label">Faixa IRRF</div>
      <div class="b-val">${faixaIrrf}</div>
    </div>
  </div>

  <div class="assinaturas">
    <div>Empregador</div>
    <div>Colaborador</div>
  </div>

</div>
<script>window.onload=()=>window.print();<\/script>
</body></html>`;

  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

export default function PayrollPage() {
  const queryClient = useQueryClient();
  const competencias = gerarCompetencias();
  const [competencia, setCompetencia] = useState(competencias[0]);
  const [tipoContratoFiltro, setTipoContratoFiltro] = useState<string>("TODOS");
  const [setorFiltro, setSetorFiltro] = useState<string>("TODOS");

  const { data: colaboradores, isLoading: loadingColab } = useQuery({
    queryKey: ["colaboradores", true],
    queryFn: () => rhApi.listar(true),
  });

  const { data: folhas, isLoading: loadingFolhas } = useQuery({
    queryKey: ["payroll", competencia],
    queryFn: () => api.get<Folha[]>(`/payroll/${competencia}`).then((r) => r.data),
  });

  const calcularMutation = useMutation({
    mutationFn: () => api.post(`/payroll/${competencia}/calcular`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", competencia] });
      toast.success("Folha calculada com sucesso");
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Erro ao calcular folha"),
  });

  const conferirMutation = useMutation({
    mutationFn: (id: number) => api.put(`/payroll/${id}/conferir`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", competencia] });
      toast.success("Folha conferida");
    },
    onError: () => toast.error("Erro ao conferir"),
  });

  const pagarMutation = useMutation({
    mutationFn: (id: number) => api.put(`/payroll/${id}/pagar`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payroll", competencia] });
      toast.success("Pagamento registrado");
    },
    onError: () => toast.error("Erro ao registrar pagamento"),
  });

  const isLoading = loadingColab || loadingFolhas;

  const folhaMap = new Map<number, Folha>();
  folhas?.forEach((f) => folhaMap.set(f.colaboradorId, f));

  const linhas: LinhaFolha[] = (colaboradores ?? []).map((c) => ({
    colaboradorId: c.id,
    nome: c.nome ?? c.terapeutaNome ?? "—",
    cpf: c.cpf ?? c.terapeutaCpf ?? null,
    setor: c.setor,
    tipoContrato: c.tipoContrato,
    cargo: c.cargo,
    salarioFixo: c.salarioFixo,
    valorPorSessao: c.valorPorSessao,
    folha: folhaMap.get(c.id) ?? null,
  }));

  const linhasFiltradas = linhas.filter((l) => {
    const contratoMatch = tipoContratoFiltro === "TODOS" || l.tipoContrato === tipoContratoFiltro;
    const setorMatch = setorFiltro === "TODOS" || l.setor === setorFiltro;
    return contratoMatch && setorMatch;
  });

  const calculados = linhasFiltradas.filter((l) => l.folha);
  const totalBruto = calculados.reduce((sum, l) => sum + (l.folha?.valorBruto ?? 0), 0);
  const totalLiquido = calculados.reduce((sum, l) => sum + (l.folha?.valorLiquido ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Folha de Pagamento</h1>
          <p className="text-sm text-muted-foreground">Calcule e gerencie pagamentos dos colaboradores</p>
        </div>
        <div className="flex gap-2">
          <Select value={tipoContratoFiltro} onValueChange={(v) => v && setTipoContratoFiltro(v)}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="Contrato" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos contratos</SelectItem>
              <SelectItem value="CLT">CLT</SelectItem>
              <SelectItem value="PJ">PJ</SelectItem>
              <SelectItem value="AUTONOMO">Autônomo</SelectItem>
            </SelectContent>
          </Select>
          <Select value={setorFiltro} onValueChange={(v) => v && setSetorFiltro(v)}>
            <SelectTrigger className="w-[150px]"><SelectValue placeholder="Setor" /></SelectTrigger>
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
          <Select value={competencia} onValueChange={(v) => v && setCompetencia(v)}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {competencias.map((c) => (
                <SelectItem key={c} value={c}>{formatCompetencia(c)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => calcularMutation.mutate()} disabled={calcularMutation.isPending}>
            <Calculator className="h-4 w-4 mr-1" />
            {calcularMutation.isPending ? "Calculando..." : "Calcular"}
          </Button>
          <Button
            variant="outline"
            onClick={() => exportarCSV(linhasFiltradas, competencia)}
            disabled={!linhasFiltradas.length}
          >
            <Download className="h-4 w-4 mr-1" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Colaboradores</p>
              <p className="text-2xl font-bold">{linhasFiltradas.length}</p>
            </div>
            <Wallet className="h-8 w-8 text-primary opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Bruto</p>
              <p className="text-xl font-bold">{formatCurrency(totalBruto)}</p>
            </div>
            <Calculator className="h-8 w-8 text-blue-500 opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Liquido</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(totalLiquido)}</p>
            </div>
            <CreditCard className="h-8 w-8 text-green-500 opacity-40" />
          </CardContent>
        </Card>
      </div>

      {/* Tabela */}
      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : !linhasFiltradas.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Wallet className="h-10 w-10 mb-2" />
            <p className="text-sm">Nenhum colaborador encontrado para este filtro</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Contrato</TableHead>
                <TableHead className="text-right">Remuneração</TableHead>
                <TableHead className="text-right">Bruto</TableHead>
                <TableHead className="text-right">INSS</TableHead>
                <TableHead className="text-right">IRRF</TableHead>
                <TableHead className="text-right">Adiant.</TableHead>
                <TableHead className="text-right">Liquido</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhasFiltradas.map((l) => {
                const f = l.folha;
                const remun = l.valorPorSessao != null && l.valorPorSessao > 0
                  ? `${formatCurrency(l.valorPorSessao)}/sessão`
                  : l.salarioFixo != null
                    ? `${formatCurrency(l.salarioFixo)} fixo`
                    : "—";
                return (
                <TableRow key={l.colaboradorId} className={!f ? "opacity-60" : ""}>
                  <TableCell className="font-medium">{l.nome}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {l.setor ? SETOR_LABEL[l.setor] ?? l.setor : "—"}
                  </TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      l.tipoContrato === "CLT" ? "bg-sky-50 text-sky-600 border-sky-200/60" :
                      l.tipoContrato === "PJ" ? "bg-orange-50 text-orange-600 border-orange-200/60" :
                      "bg-slate-50 text-slate-500 border-slate-200/60"
                    }`}>
                      {l.tipoContrato === "AUTONOMO" ? "Autônomo" : l.tipoContrato}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-sm">{remun}</TableCell>
                  <TableCell className="text-right text-sm">
                    {f ? formatCurrency(f.valorBruto) : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm text-red-600">
                    {f && f.descontoInss > 0 ? formatCurrency(f.descontoInss) : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm text-red-600">
                    {f && f.descontoIrrf > 0 ? formatCurrency(f.descontoIrrf) : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm text-red-600">
                    {f && f.totalAdiantamentos > 0 ? formatCurrency(f.totalAdiantamentos) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium text-green-600">
                    {f ? formatCurrency(f.valorLiquido) : "—"}
                  </TableCell>
                  <TableCell>
                    {f ? (
                      <StatusBadge type="folha" status={f.status} />
                    ) : (
                      <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium bg-slate-50 text-slate-400 border-slate-200/60">
                        Pendente
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      {f && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          title="Imprimir contracheque"
                          onClick={() => imprimirContracheque(l)}
                        >
                          <Printer className="h-3 w-3" />
                        </Button>
                      )}
                      {f?.status === "CALCULADA" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => conferirMutation.mutate(f.id)}
                          disabled={conferirMutation.isPending}
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Conferir
                        </Button>
                      )}
                      {f?.status === "CONFERIDA" && (
                        <Button
                          size="sm"
                          className="text-xs"
                          onClick={() => pagarMutation.mutate(f.id)}
                          disabled={pagarMutation.isPending}
                        >
                          <CreditCard className="h-3 w-3 mr-1" />
                          Pagar
                        </Button>
                      )}
                      {f?.status === "PAGA" && (
                        <span className="text-xs text-muted-foreground">
                          {formatDate(f.dataPagamento)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
