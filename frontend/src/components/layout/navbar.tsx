"use client";

import { usePathname } from "next/navigation";
import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/pacientes": "Pacientes",
  "/terapeutas": "Terapeutas",
  "/planos": "Planos de Saude",
  "/recepcao": "Recepcao",
  "/recepcao/agenda": "Agenda do Dia",
  "/financeiro/lancamentos": "Lancamentos",
  "/financeiro/contas": "Contas",
  "/payroll": "Folha de Pagamento",
};

export function Navbar() {
  const pathname = usePathname();
  const title = pageTitles[pathname || ""] || "Clinica Karine";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card px-4 shadow-sm">
      <h1 className="text-base font-semibold">{title}</h1>

      <div className="ml-auto flex items-center gap-2">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar..."
            className="w-60 pl-8 h-9 bg-muted/50"
          />
        </div>

        <Button variant="ghost" size="icon" className="relative h-9 w-9">
          <Bell className="h-4 w-4" />
          <Badge className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-[10px]">
            3
          </Badge>
        </Button>
      </div>
    </header>
  );
}
