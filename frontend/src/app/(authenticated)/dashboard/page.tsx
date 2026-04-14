"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  Users,
  CalendarCheck,
  CreditCard,
  FileText,
  Stethoscope,
  ClipboardList,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import { relatoriosApi } from "@/lib/api/relatorios";
import { atendimentosApi } from "@/lib/api/atendimentos";
import { pacientesApi } from "@/lib/api/pacientes";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function getMonthRange() {
  const now = new Date();
  const inicio = new Date(now.getFullYear(), now.getMonth(), 1);
  const fim = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    inicio: inicio.toISOString().split("T")[0],
    fim: fim.toISOString().split("T")[0],
  };
}

function getLast6MonthsRange() {
  const now = new Date();
  const inicio = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const fim = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    inicio: inicio.toISOString().split("T")[0],
    fim: fim.toISOString().split("T")[0],
  };
}

const PIE_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4"];

const ATALHOS = [
  { label: "Agenda", icon: CalendarCheck, href: "/recepcao/agenda", color: "text-green-600" },
  { label: "Recepção", icon: ClipboardList, href: "/recepcao", color: "text-blue-600" },
  { label: "Financeiro", icon: CreditCard, href: "/financeiro/lancamentos", color: "text-purple-600" },
  { label: "Pacientes", icon: Users, href: "/pacientes", color: "text-cyan-600" },
  { label: "Relatórios", icon: FileText, href: "/relatorios", color: "text-amber-600" },
  { label: "Terapeutas", icon: Stethoscope, href: "/terapeutas", color: "text-pink-600" },
];

export default function DashboardPage() {
  const router = useRouter();
  const { inicio, fim } = getMonthRange();
  const range6m = getLast6MonthsRange();

  const { data: financeiro, isLoading: loadingFin } = useQuery({
    queryKey: ["dashboard-financeiro", inicio, fim],
    queryFn: () => relatoriosApi.financeiro(inicio, fim),
  });

  const { data: financeiro6m } = useQuery({
    queryKey: ["dashboard-financeiro-6m", range6m.inicio, range6m.fim],
    queryFn: () => relatoriosApi.financeiro(range6m.inicio, range6m.fim),
  });

  const { data: inadimplentes, isLoading: loadingInad } = useQuery({
    queryKey: ["dashboard-inadimplentes"],
    queryFn: () => relatoriosApi.inadimplentes(),
  });

  const { data: pacientes, isLoading: loadingPac } = useQuery({
    queryKey: ["dashboard-pacientes"],
    queryFn: () => pacientesApi.listar(),
  });

  const { data: resumoMes } = useQuery({
    queryKey: ["dashboard-agenda", new Date().getMonth() + 1, new Date().getFullYear()],
    queryFn: () => atendimentosApi.resumoMes(new Date().getMonth() + 1, new Date().getFullYear()),
  });

  const totalEntradas = financeiro?.totalEntradas || 0;
  const totalSaidas = financeiro?.totalSaidas || 0;
  const saldo = financeiro?.saldo || 0;
  const totalInadimplentes = inadimplentes?.totalDevido || 0;
  const qtdInadimplentes = inadimplentes?.pacientes?.length || 0;

  // Dados para gráfico Receita x Despesa (agrupado por mês)
  const receitaDespesaData = useMemo(() => {
    if (!financeiro6m?.itens) return [];
    const porMes: Record<string, { receita: number; despesa: number }> = {};

    financeiro6m.itens.forEach((item: any) => {
      const mes = item.data.substring(0, 7); // YYYY-MM
      if (!porMes[mes]) porMes[mes] = { receita: 0, despesa: 0 };
      const valor = typeof item.valor === "number" ? item.valor : parseFloat(item.valor);
      if (item.tipo === "ENTRADA") {
        porMes[mes].receita += valor;
      } else {
        porMes[mes].despesa += valor;
      }
    });

    return Object.entries(porMes)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mes, vals]) => {
        const [ano, m] = mes.split("-");
        const label = new Date(parseInt(ano), parseInt(m) - 1).toLocaleDateString("pt-BR", { month: "short" });
        return {
          mes: label,
          Receita: Number(vals.receita.toFixed(2)),
          Despesa: Number(vals.despesa.toFixed(2)),
        };
      });
  }, [financeiro6m]);

  // Dados para gráfico Despesas por Categoria
  const despesasPorCategoria = useMemo(() => {
    if (!financeiro?.itens) return [];
    const porCat: Record<string, number> = {};

    financeiro.itens
      .filter((item: any) => item.tipo === "SAIDA")
      .forEach((item: any) => {
        const cat = item.categoria || "Outros";
        const valor = typeof item.valor === "number" ? item.valor : parseFloat(item.valor);
        porCat[cat] = (porCat[cat] || 0) + valor;
      });

    return Object.entries(porCat)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [financeiro]);

  // Dados para gráfico de atendimentos do mês
  const atendimentosData = useMemo(() => {
    if (!resumoMes) return [];
    return resumoMes.map((r: any) => {
      const dia = new Date(r.data + "T12:00:00").getDate();
      return { dia: `${dia}`, total: r.total };
    });
  }, [resumoMes]);

  const isLoading = loadingFin || loadingInad || loadingPac;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral — {new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Receita do Mês"
          value={formatCurrency(totalEntradas)}
          icon={TrendingUp}
          color="bg-emerald-500"
          loading={loadingFin}
        />
        <KpiCard
          title="Despesas do Mês"
          value={formatCurrency(totalSaidas)}
          icon={TrendingDown}
          color="bg-red-500"
          loading={loadingFin}
        />
        <KpiCard
          title="Saldo do Mês"
          value={formatCurrency(saldo)}
          icon={DollarSign}
          color="bg-blue-500"
          loading={loadingFin}
        />
        <KpiCard
          title={`Inadimplentes (${qtdInadimplentes})`}
          value={formatCurrency(totalInadimplentes)}
          icon={AlertTriangle}
          color="bg-amber-500"
          loading={loadingInad}
        />
      </div>

      {/* Atalhos */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">Atalhos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {ATALHOS.map((a) => (
              <Button
                key={a.href}
                variant="outline"
                className="gap-2"
                onClick={() => router.push(a.href)}
              >
                <a.icon className={`h-4 w-4 ${a.color}`} />
                {a.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Gráficos */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Receita x Despesa */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Receita x Despesa <span className="text-muted-foreground font-normal">(últimos 6 meses)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {receitaDespesaData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={receitaDespesaData}>
                  <defs>
                    <linearGradient id="colorReceita" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorDespesa" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="mes" className="text-xs" tick={{ fontSize: 12 }} />
                  <YAxis className="text-xs" tick={{ fontSize: 12 }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: 8, fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="Receita" stroke="#10b981" fillOpacity={1} fill="url(#colorReceita)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Despesa" stroke="#ef4444" fillOpacity={1} fill="url(#colorDespesa)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
                Sem dados financeiros no período
              </div>
            )}
          </CardContent>
        </Card>

        {/* Despesas por Categoria */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Despesas por Categoria <span className="text-muted-foreground font-normal">(mês atual)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {despesasPorCategoria.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={despesasPorCategoria}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {despesasPorCategoria.map((_entry, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend
                    wrapperStyle={{ fontSize: 11 }}
                    formatter={(value) => <span className="text-xs">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
                Sem despesas no período
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Atendimentos do mês */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Atendimentos do Mês <span className="text-muted-foreground font-normal">(por dia)</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {atendimentosData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={atendimentosData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="dia" className="text-xs" tick={{ fontSize: 10 }} />
                <YAxis className="text-xs" tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Atendimentos" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-muted-foreground text-sm">
              Nenhum atendimento agendado neste mês
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resumo rápido */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Pacientes Cadastrados</p>
              <p className="text-2xl font-bold">{loadingPac ? "..." : pacientes?.length || 0}</p>
            </div>
            <Users className="h-8 w-8 text-cyan-500 opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Atendimentos (mês)</p>
              <p className="text-2xl font-bold">{resumoMes?.reduce((acc: number, r: any) => acc + r.total, 0) || 0}</p>
            </div>
            <CalendarCheck className="h-8 w-8 text-blue-500 opacity-40" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Glosas Pendentes</p>
              <p className="text-2xl font-bold">-</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-500 opacity-40" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  icon: Icon,
  color,
  loading,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
  loading: boolean;
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="flex items-stretch">
          <div className={`${color} w-2`} />
          <div className="flex-1 p-4">
            <p className="text-xs text-muted-foreground mb-1">{title}</p>
            {loading ? (
              <Skeleton className="h-7 w-24" />
            ) : (
              <p className="text-xl font-bold">{value}</p>
            )}
          </div>
          <div className="flex items-center pr-4">
            <Icon className="h-8 w-8 text-muted-foreground/30" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
