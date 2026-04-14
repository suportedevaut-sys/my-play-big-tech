"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { Loader2, ShieldCheck, HeartPulse, Activity } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch {
      setError("Email ou senha incorretos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-white">
      {/* Grid lines decorativas */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-0 bottom-0 left-[6%] w-px bg-slate-100" />
        <div className="absolute top-0 bottom-0 left-[50%] w-px bg-slate-100 hidden lg:block" />
        <div className="absolute top-0 bottom-0 right-[6%] w-px bg-slate-100" />
        <div className="absolute left-0 right-0 top-[100px] h-px bg-slate-100" />
        <div className="absolute left-0 right-0 bottom-[6%] h-px bg-slate-100" />
      </div>

      {/* Beam animado vertical */}
      <div className="absolute top-0 bottom-0 left-[50%] w-px overflow-hidden z-10 hidden lg:block">
        <div
          className="absolute w-px h-[200px]"
          style={{
            background: "linear-gradient(180deg, transparent, #0e9aa7, transparent)",
            animation: "beam-v 6s infinite",
          }}
        />
      </div>

      {/* Lado esquerdo — branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative z-20">
        {/* Logo + Nome */}
        <div className="animate-login-reveal" style={{ animationDelay: "0.1s" }}>
          <div className="flex items-center gap-3">
            <img
              src="https://clinicaacquadesenvolver.com.br/wp-content/uploads/2024/01/logo-acqua.png"
              alt="Estúdio Acqua Desenvolver"
              className="h-12 w-auto"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                const fallback = target.nextElementSibling as HTMLElement;
                if (fallback) fallback.style.display = "flex";
              }}
            />
            <div
              className="hidden items-center justify-center w-12 h-12 rounded-xl"
              style={{ background: "linear-gradient(135deg, #126B93, #0e9aa7)" }}
            >
              <HeartPulse className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
                Estúdio Acqua
              </h2>
              <p className="text-xs text-slate-400 tracking-wide">DESENVOLVER</p>
            </div>
          </div>
        </div>

        {/* Texto central */}
        <div className="max-w-md">
          <h1
            className="text-5xl xl:text-6xl font-semibold text-slate-900 tracking-tight leading-[1] animate-login-reveal"
            style={{ animationDelay: "0.2s" }}
          >
            Sistema de
            <span className="block" style={{ color: "#126B93" }}>
              Gestão
            </span>
            <span className="block text-slate-300">Clínica</span>
          </h1>

          <p
            className="mt-8 text-base text-slate-400 leading-relaxed animate-login-reveal"
            style={{ animationDelay: "0.4s" }}
          >
            Plataforma integrada para gerenciamento de atendimentos,
            financeiro e prontuários da clínica.
          </p>

          {/* Feature pills */}
          <div
            className="mt-8 flex flex-wrap gap-3 animate-login-reveal"
            style={{ animationDelay: "0.5s" }}
          >
            {[
              { icon: Activity, label: "Agenda" },
              { icon: ShieldCheck, label: "Financeiro" },
              { icon: HeartPulse, label: "Prontuários" },
            ].map((f) => (
              <div
                key={f.label}
                className="flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white text-sm text-slate-600"
              >
                <f.icon className="h-4 w-4" style={{ color: "#0e9aa7" }} />
                {f.label}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div
          className="animate-login-reveal"
          style={{ animationDelay: "0.6s" }}
        >
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: "#578860" }} />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: "#578860" }} />
              </span>
              <span className="text-xs text-slate-400 font-mono tracking-wide">
                SISTEMA ATIVO
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Lado direito — formulário */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative z-20">
        <div
          className="w-full max-w-sm animate-login-reveal"
          style={{ animationDelay: "0.3s" }}
        >
          {/* Logo mobile */}
          <div className="lg:hidden text-center mb-10">
            <div
              className="mx-auto mb-4 w-14 h-14 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #126B93, #0e9aa7)" }}
            >
              <HeartPulse className="h-7 w-7 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900">
              Estúdio Acqua Desenvolver
            </h2>
            <p className="text-sm text-slate-400 mt-1">Sistema de Gestão Clínica</p>
          </div>

          {/* Header form */}
          <div className="mb-8">
            <h3 className="text-2xl font-semibold text-slate-900 tracking-tight">
              Bem-vindo de volta
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Acesse sua conta para continuar
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-xs font-semibold text-slate-500 uppercase tracking-wider"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-300 outline-none transition-all focus:border-[#126B93] focus:ring-2 focus:ring-[#126B93]/10"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="text-xs font-semibold text-slate-500 uppercase tracking-wider"
              >
                Senha
              </label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-300 outline-none transition-all focus:border-[#126B93] focus:ring-2 focus:ring-[#126B93]/10"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-red-50 border border-red-100">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg text-sm font-medium text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-[#126B93]/20 hover:shadow-xl hover:shadow-[#126B93]/30 hover:brightness-110"
              style={{ background: "linear-gradient(135deg, #126B93, #0e9aa7)" }}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </button>
          </form>

          {/* Divider + info */}
          <div className="mt-10 pt-6 border-t border-slate-100">
            <p className="text-[11px] text-slate-300 text-center tracking-wide">
              &copy; {new Date().getFullYear()} Estúdio Acqua Desenvolver. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </div>

      {/* CSS animations */}
      <style>{`
        @keyframes beam-v {
          0% { top: -200px; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes login-reveal {
          0% {
            clip-path: inset(100% 0 0 0);
            transform: translateY(20px);
            opacity: 0;
          }
          100% {
            clip-path: inset(0 0 0 0);
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-login-reveal {
          opacity: 0;
          animation: login-reveal 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
}
