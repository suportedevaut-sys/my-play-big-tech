"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  UserCog,
  Shield,
  CalendarCheck,
  DollarSign,
  Receipt,
  Wallet,
  ClipboardList,
  FileText,
  AlertCircle,
  BarChart3,
  BookOpen,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/auth-context";

const menuGroups = [
  {
    label: "Principal",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Cadastros",
    items: [
      { title: "Pacientes", href: "/pacientes", icon: Users },
      { title: "Terapeutas", href: "/terapeutas", icon: UserCog },
      { title: "Planos de Saude", href: "/planos", icon: Shield },
    ],
  },
  {
    label: "Operacional",
    items: [
      { title: "Recepcao", href: "/recepcao", icon: ClipboardList },
      { title: "Agenda", href: "/recepcao/agenda", icon: CalendarCheck },
      { title: "Prontuarios", href: "/prontuarios", icon: BookOpen },
    ],
  },
  {
    label: "Financeiro",
    items: [
      { title: "Lancamentos", href: "/financeiro/lancamentos", icon: DollarSign },
      { title: "Contas", href: "/financeiro/contas", icon: Receipt },
      { title: "Faturamento TISS", href: "/faturamento", icon: FileText },
      { title: "Glosas", href: "/glosas", icon: AlertCircle },
      { title: "Folha de Pagamento", href: "/payroll", icon: Wallet },
      { title: "Relatorios", href: "/relatorios", icon: BarChart3 },
    ],
  },
];

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col bg-sidebar text-sidebar-foreground transition-all duration-300",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Header */}
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 font-bold">
          K
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-semibold truncate">Clinica Karine</p>
            <p className="text-[10px] text-sidebar-foreground/60">Sistema de Gestao</p>
          </div>
        )}
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-2">
        {menuGroups.map((group) => (
          <div key={group.label} className="mb-2">
            {!collapsed && (
              <p className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-sidebar-foreground/40">
                {group.label}
              </p>
            )}
            {collapsed && <Separator className="mx-2 my-1 bg-sidebar-border" />}
            {group.items.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "mx-2 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}
                  title={collapsed ? item.title : undefined}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.title}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-sidebar-border p-2">
        {!collapsed && (
          <div className="mb-2 flex items-center gap-2 rounded-md px-2 py-1.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-medium">
              {user?.nome?.charAt(0) || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{user?.nome || "Usuario"}</p>
              <p className="text-[10px] text-sidebar-foreground/50">{user?.role || ""}</p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="mx-0.5 flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
          title={collapsed ? "Sair" : undefined}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-[18px] flex h-6 w-6 items-center justify-center rounded-full border bg-card text-muted-foreground shadow-sm hover:bg-accent"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>
    </aside>
  );
}
