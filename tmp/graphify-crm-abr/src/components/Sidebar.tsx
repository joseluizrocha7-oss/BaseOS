"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calculator,
  KanbanSquare,
  Users,
  ChevronDown,
  LogOut,
  Menu,
  X,
  Factory,
  Layers,
  ChevronRight,
  UserCog,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MARCA } from "@/lib/marca";
import { signOut } from "@/lib/auth-client";

const navItems = [
  {
    label: "Dashboard",
    href: "/painel",
    icon: LayoutDashboard,
  },
  {
    label: "Leads",
    href: "/leads",
    icon: Users,
  },
  {
    label: "Funil",
    href: "/pipeline",
    icon: KanbanSquare,
  },
  {
    label: "Comissões",
    href: "/financeiro",
    icon: Calculator,
  },
  {
    label: "Renovações",
    href: "/renovacoes",
    icon: LayoutDashboard,
  },
  {
    label: "Operadoras",
    href: "/operadoras",
    icon: Factory,
  },
  {
    label: "Tabelas",
    href: "/tabelas",
    icon: Layers,
  },
  {
    label: "Equipe",
    href: "/equipe",
    icon: UserCog,
    // Administrar acesso e do gestor. Corretor nem ve o item.
    somenteGestor: true,
  },
  {
    label: "Minha conta",
    href: "/conta",
    icon: UserRound,
  },
];

export type UsuarioSidebar = {
  nome: string;
  email: string;
  papel: "gestor" | "corretor";
};

export default function Sidebar({
  companyName = "ABR Corretora",
  usuario,
}: {
  companyName?: string;
  usuario: UsuarioSidebar;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const NavContent = () => (
    <div className="flex flex-col h-full bg-white">
      {/* Branding Area */}
      <div className={cn(
        "p-6 flex items-center gap-3 transition-all duration-300",
        collapsed ? "px-4 justify-center" : "px-6"
      )}>
        <div className="flex items-center gap-2.5">
          <div className="relative flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl bg-gradient-to-br from-[#279AF1] to-[#032B6B] shadow-lg shadow-blue-500/20 transform transition-transform hover:scale-105 active:scale-95 cursor-pointer">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              className="w-5 h-5 text-white" 
              stroke="currentColor" 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-none">
              <span className="text-lg font-black tracking-tighter text-[#032B6B]">
                {MARCA.nome}
                <span className="text-[#279AF1]">{MARCA.nomeDestaque}</span>
              </span>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-0.5">
                {MARCA.assinatura}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto custom-scrollbar">
        {navItems
          .filter((item) => !item.somenteGestor || usuario.papel === "gestor")
          .map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative",
                isActive 
                  ? "bg-slate-50 text-[#032B6B] shadow-sm ring-1 ring-slate-200" 
                  : "text-slate-500 hover:text-[#032B6B] hover:bg-slate-50"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-lg transition-colors",
                isActive ? "bg-[#279AF1] text-white shadow-md shadow-blue-400/30" : "bg-slate-100 group-hover:bg-slate-200"
              )}>
                <Icon size={18} />
              </div>
              {!collapsed && (
                <span className="text-sm font-semibold flex-1 mb-0.5 tracking-tight">{item.label}</span>
              )}
              {isActive && !collapsed && (
                <ChevronRight size={14} className="text-[#032B6B]/40" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Rodape: quem esta na sessao */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className={cn(
          "flex items-center gap-3 p-2 rounded-2xl border border-transparent",
          collapsed && "justify-center"
        )}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-slate-200 to-slate-100 border border-slate-300 flex items-center justify-center flex-shrink-0 text-[#032B6B] shadow-inner text-xs font-bold">
            {usuario.nome.charAt(0).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#032B6B] truncate">{usuario.nome}</p>
              <p className="text-[10px] text-slate-400 font-medium">
                {usuario.papel === "gestor" ? "Gestor" : "Corretor"}
              </p>
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            onClick={async () => {
              await signOut();
              router.push("/login");
              router.refresh();
            }}
            className="mt-2 group flex items-center justify-center gap-2 w-full py-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all text-xs font-bold"
          >
            <LogOut size={14} className="group-hover:rotate-12 transition-transform" />
            <span>Sair</span>
          </button>
        )}
      </div>

      {/* Toggle button float */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full hidden md:flex items-center justify-center text-slate-400 hover:text-[#032B6B] hover:shadow-md transition-all z-50 self-center"
      >
        {collapsed ? <ChevronRight size={12} /> : <Menu size={12} />}
      </button>
    </div>
  );

  return (
    <>
      <button
        className="md:hidden fixed top-4 left-4 z-50 w-10 h-10 bg-white shadow-xl border border-slate-200 rounded-xl flex items-center justify-center text-[#032B6B]"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-[#032B6B]/20 z-40 backdrop-blur-md transition-all"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 h-full z-40 transition-transform duration-300 md:relative",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          collapsed ? "w-20" : "w-64"
        )}
      >
        <NavContent />
      </aside>
    </>
  );
}
