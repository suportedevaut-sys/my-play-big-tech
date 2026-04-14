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
  HeartPulse,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
    label: "RH",
    items: [
      { title: "Colaboradores", href: "/rh/colaboradores", icon: Briefcase },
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
      {/* Header — Logo */}
      <div className="flex h-14 items-center gap-3 border-b border-sidebar-border px-3">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          style={{ background: "linear-gradient(135deg, #0e9aa7, #126B93)" }}
        >
          <HeartPulse className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-semibold truncate tracking-tight">Acqua</p>
            <p className="text-[10px] text-sidebar-foreground/50 uppercase tracking-wider">
              Desenvolver
            </p>
          </div>
        )}
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {menuGroups.map((group) => (
          <div key={group.label} className="mb-3">
            {!collapsed && (
              <p className="px-2 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-sidebar-foreground/35">
                {group.label}
              </p>
            )}
            {collapsed && <div className="mx-1 my-2 h-px bg-sidebar-border" />}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-all duration-200",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-sm shadow-black/10"
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
                    )}
                    title={collapsed ? item.title : undefined}
                  >
                    <item.icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive ? "text-[#0e9aa7]" : "text-sidebar-foreground/40 group-hover:text-sidebar-foreground/70"
                      )}
                    />
                    {!collapsed && <span className="truncate">{item.title}</span>}
                    {isActive && !collapsed && (
                      <div className="ml-auto h-1.5 w-1.5 rounded-full bg-[#0e9aa7]" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer — User */}
      <div className="border-t border-sidebar-border p-2">
        {!collapsed && (
          <div className="mb-2 flex items-center gap-2.5 rounded-lg px-2.5 py-2">
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #0e9aa7, #126B93)" }}
            >
              {user?.nome?.charAt(0) || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{user?.nome || "Usuario"}</p>
              <p className="text-[10px] text-sidebar-foreground/40 uppercase tracking-wider">
                {user?.role || ""}
              </p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-sidebar-foreground/50 transition-colors hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
          title={collapsed ? "Sair" : undefined}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>

      {/* Toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-[18px] flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-600"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>
    </aside>
  );
}
