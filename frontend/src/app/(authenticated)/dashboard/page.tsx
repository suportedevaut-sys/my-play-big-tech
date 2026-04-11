"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Users, TrendingUp, AlertTriangle } from "lucide-react";

const stats = [
  { title: "Entradas (Mes)", value: "R$ 0,00", icon: DollarSign, color: "text-green-600" },
  { title: "Saidas (Mes)", value: "R$ 0,00", icon: TrendingUp, color: "text-red-500" },
  { title: "Pacientes Ativos", value: "0", icon: Users, color: "text-blue-600" },
  { title: "Inadimplentes", value: "0", icon: AlertTriangle, color: "text-amber-500" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
