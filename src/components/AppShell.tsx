"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import {
  Archive,
  Briefcase,
  Calendar,
  CalendarCheck2,
  ClipboardCheck,
  Command,
  DollarSign,
  FolderLock,
  Ghost,
  GitCommitHorizontal,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  RotateCcw,
  ShieldCheck,
  Sun,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  canAccessFinance,
  canApproveAccounts,
  getAreaMeta,
  ROLE_META,
} from "@/lib/domain";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useZeus } from "@/lib/store";
import type { SeasonYear } from "@/lib/types";
import { MemberAvatar } from "./MemberAvatar";

export type NavTab =
  | "dashboard"
  | "sprints"
  | "areas"
  | "graph"
  | "revisoes"
  | "archive"
  | "flight"
  | "calendar"
  | "ranking"
  | "meetings"
  | "financeiro"
  | "marketing"
  | "gestao"
  | "admin";

const THEME_KEY = "zeus_theme";
const THEME_EVENT = "zeus-theme-change";
const SIDEBAR_KEY = "zeus_sidebar_collapsed";
const SIDEBAR_EVENT = "zeus-sidebar-change";

function subscribeStorageEvent(eventName: string, callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(eventName, callback);
  };
}

function getThemeSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  const saved = localStorage.getItem(THEME_KEY);
  return saved ? saved === "dark" : true;
}

function getSidebarSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(SIDEBAR_KEY) === "1";
}

export function AppShell({
  activeTab,
  onTabChange,
  onOpenProfile,
  onOpenPalette,
  onOpenTour,
  children,
}: {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenProfile: (memberId: string) => void;
  onOpenPalette: () => void;
  onOpenTour?: () => void;
  children: React.ReactNode;
}) {
  const {
    state,
    currentUser,
    ghostMembersEnabled,
    toggleGhostMembers,
    switchUser,
    resetDemo,
    toggleMyLabPresence,
    signOut,
    setActiveSeason,
  } = useZeus();
  const dark = useSyncExternalStore(
    (cb) => subscribeStorageEvent(THEME_EVENT, cb),
    getThemeSnapshot,
    () => true
  );
  const collapsed = useSyncExternalStore(
    (cb) => subscribeStorageEvent(SIDEBAR_EVENT, cb),
    getSidebarSnapshot,
    () => false
  );
  const [show2027Modal, setShow2027Modal] = useState(false);

  useEffect(() => {
    if (!show2027Modal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShow2027Modal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [show2027Modal]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const toggleTheme = () => {
    const next = !dark;
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const toggleSidebar = () => {
    const next = !collapsed;
    localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  };

  const pendingCount = state.members.filter((m) => m.accountStatus === "pending").length;
  const isAdmin = canApproveAccounts(currentUser);
  const hasFinanceAccess = canAccessFinance(currentUser);

  const platformNav: Array<{
    id: NavTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Visão Geral", shortLabel: "Início", icon: LayoutDashboard },
    { id: "sprints", label: "Sprints", shortLabel: "Sprints", icon: ListChecks },
    { id: "areas", label: "Áreas Técnicas", shortLabel: "Áreas", icon: FolderLock },
    { id: "graph", label: "Grafo Obsidian", shortLabel: "Grafo", icon: Network },
    { id: "revisoes", label: "Design Freeze", shortLabel: "Revisões", icon: GitCommitHorizontal },
    { id: "archive", label: "Acervo & Relatórios", shortLabel: "Acervo", icon: Archive },
    { id: "flight", label: "Voo & Lições SAE", shortLabel: "Voo", icon: ClipboardCheck },
    { id: "calendar", label: "Calendário", shortLabel: "Agenda", icon: Calendar },
    { id: "ranking", label: "Equipe & Perfis", shortLabel: "Equipe", icon: Users },
    { id: "meetings", label: "Reuniões", shortLabel: "Chamada", icon: CalendarCheck2 },
  ];

  const corporateNav: Array<{
    id: NavTab;
    areaId: string;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    locked?: boolean;
  }> = [
    {
      id: "financeiro",
      areaId: "financeiro",
      label: "Financeiro",
      shortLabel: "Fin.",
      icon: DollarSign,
      locked: !hasFinanceAccess,
    },
    {
      id: "marketing",
      areaId: "marketing",
      label: "Marketing",
      shortLabel: "Mkt",
      icon: Megaphone,
    },
    {
      id: "gestao",
      areaId: "gestao",
      label: "Gestão & OKRs",
      shortLabel: "Gestão",
      icon: Briefcase,
    },
  ];

  const managementNav = isAdmin
    ? [
        {
          id: "admin" as const,
          label: "Gestão & Contas",
          shortLabel: "Gestão",
          icon: ShieldCheck,
          badge: pendingCount || undefined,
        },
      ]
    : [];

  const allNav = [...platformNav, ...corporateNav, ...managementNav];
  const approvedMembers = state.members.filter((m) => m.accountStatus === "approved");

  const activeNavClass =
    "bg-[var(--surface-2)] text-[var(--ink)] border-[var(--hairline)] font-medium";
  const inactiveNavClass =
    "text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)]/50 border-transparent";

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--canvas)] text-[var(--ink)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 border-r border-[var(--hairline)] bg-[var(--surface-1)] transition-[width] duration-200 z-30 ${
          collapsed ? "md:w-[58px]" : "md:w-[232px]"
        }`}
      >
        <div className="h-12 px-3 flex items-center justify-between gap-2 border-b border-[var(--hairline)]">
          <div className={`flex items-center gap-2 min-w-0 ${collapsed ? "mx-auto" : ""}`}>
            <div className="h-6 w-6 rounded-md bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-500 shrink-0">
              <Zap className="h-3.5 w-3.5 fill-amber-500" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex items-baseline gap-1.5">
                <span className="font-display text-sm font-bold tracking-tight truncate">
                  ZEUS
                </span>
                <span className="font-mono text-[10px] text-[var(--ink-subtle)] tracking-wider">
                  UEMA
                </span>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              onClick={toggleSidebar}
              title="Retrair menu lateral"
              aria-label="Retrair menu lateral"
              className="h-6 w-6 rounded flex items-center justify-center text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] shrink-0 transition-colors"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="px-2 pt-2 flex justify-center">
            <button
              onClick={toggleSidebar}
              title="Expandir menu lateral"
              aria-label="Expandir menu lateral"
              className="h-7 w-full rounded flex items-center justify-center text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors"
            >
              <PanelLeftOpen className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <nav data-tour="sidebar-nav" className="flex-1 px-2 py-3 space-y-4 overflow-y-auto">
          {/* Group 1: Engenharia & Plataforma */}
          <div className="space-y-0.5">
            {!collapsed && (
              <div className="px-2.5 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-subtle)]">
                Engenharia
              </div>
            )}
            {platformNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  title={item.label}
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center ${
                    collapsed ? "justify-center px-0 py-2" : "justify-between px-2.5 py-1.5"
                  } rounded-md text-[13px] border transition-colors ${
                    active ? activeNavClass : inactiveNavClass
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? "text-amber-500" : "opacity-75"
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Group 2: Corporativo / Empresarial */}
          {corporateNav.length > 0 && (
            <div className="space-y-0.5 pt-2.5 border-t border-[var(--hairline)]">
              {!collapsed && (
                <div className="px-2.5 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-subtle)]">
                  Corporativo
                </div>
              )}
              {corporateNav.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const meta = getAreaMeta(item.areaId);
                return (
                  <button
                    key={item.id}
                    title={item.locked ? `${item.label} (Acesso restrito)` : item.label}
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center ${
                      collapsed ? "justify-center px-0 py-2" : "justify-between px-2.5 py-1.5"
                    } rounded-md text-[13px] border transition-colors ${
                      active ? activeNavClass : inactiveNavClass
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.colorHex }}
                      />
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!collapsed && item.locked && (
                      <Lock className="h-3 w-3 text-[var(--ink-subtle)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Group 3: Liderança */}
          {managementNav.length > 0 && (
            <div className="space-y-0.5 pt-2.5 border-t border-[var(--hairline)]">
              {!collapsed && (
                <div className="px-2.5 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ink-subtle)]">
                  Liderança
                </div>
              )}
              {managementNav.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    title={item.label}
                    onClick={() => onTabChange(item.id)}
                    className={`relative w-full flex items-center ${
                      collapsed ? "justify-center px-0 py-2" : "justify-between px-2.5 py-1.5"
                    } rounded-md text-[13px] border transition-colors ${
                      active ? activeNavClass : inactiveNavClass
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? "text-amber-500" : "opacity-75"
                        }`}
                      />
                      {!collapsed && <span>{item.label}</span>}
                    </span>
                    {!collapsed && item.badge ? (
                      <span className="rounded-full bg-amber-500/15 text-amber-500 px-1.5 font-mono text-[10px] font-medium tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                    {collapsed && item.badge ? (
                      <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        <div className="p-2 border-t border-[var(--hairline)] space-y-1.5">
          <button
            onClick={() => onOpenProfile(currentUser.id)}
            title={currentUser.fullName}
            className={`w-full text-left rounded-md hover:bg-[var(--surface-2)] ${
              collapsed ? "p-1.5 flex justify-center" : "px-2 py-1.5 flex items-center gap-2.5"
            } transition-colors`}
          >
            <MemberAvatar member={currentUser} size="sm" />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate text-[var(--ink)]">
                  {currentUser.fullName}
                </div>
                <div className="text-[10px] text-[var(--ink-subtle)] truncate">
                  {ROLE_META[currentUser.role].label}
                </div>
              </div>
            )}
          </button>

          {!collapsed && (
            <div className="text-[10px] text-[var(--ink-subtle)] flex items-center justify-between px-2 pb-0.5">
              <span>{isSupabaseConfigured ? "Online" : "Modo Demo"}</span>
              {isSupabaseConfigured ? (
                <button
                  onClick={() => void signOut()}
                  title="Sair da conta"
                  className="inline-flex items-center gap-1 hover:text-[var(--ink)] transition-colors"
                >
                  <LogOut className="h-3 w-3" />
                  Sair
                </button>
              ) : (
                <button
                  onClick={resetDemo}
                  title="Resetar dados de demonstração"
                  className="inline-flex items-center gap-1 hover:text-[var(--ink)] transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`flex-1 flex flex-col min-w-0 pb-20 md:pb-10 transition-[padding] duration-200 ${
          collapsed ? "md:pl-[58px]" : "md:pl-[232px]"
        }`}
      >
        <header className="sticky top-0 z-20 h-12 border-b border-[var(--hairline)] bg-[var(--canvas)]/88 backdrop-blur-md px-4 md:px-7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 md:hidden">
            <div className="h-6 w-6 rounded-md bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-500">
              <Zap className="h-3.5 w-3.5 fill-amber-500" />
            </div>
            <span className="font-display text-sm font-bold tracking-tight">ZEUS</span>
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--ink-subtle)]">
            {/* Season Switcher: 2026 | 2027 */}
            <div
              data-tour="season-switcher"
              className="inline-flex rounded-md border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5 font-mono text-[11px]"
            >
              {([2026, 2027] as SeasonYear[]).map((yr) => {
                const active = state.activeSeason === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      if (yr === 2027) {
                        setShow2027Modal(true);
                      } else {
                        setActiveSeason(2026);
                      }
                    }}
                    className={`rounded px-2 py-0.5 font-medium transition-colors ${
                      active
                        ? "bg-[var(--surface-1)] text-[var(--ink)] shadow-2xs"
                        : "text-[var(--ink-subtle)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline text-[var(--hairline-strong)]">/</span>
            <span className="hidden md:inline font-display text-[13px] text-[var(--ink)] font-medium">
              {allNav.find((i) => i.id === activeTab)?.label ?? "Visão Geral"}
            </span>
          </div>

          <div data-tour="header-actions" className="flex items-center gap-1.5">
            {onOpenTour && (
              <button
                type="button"
                onClick={onOpenTour}
                title="Abrir tutorial guiado da plataforma"
                className="h-7 rounded-md px-2 text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] inline-flex items-center gap-1.5 transition-colors"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Tutorial</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenPalette}
              title="Busca rápida (Ctrl+K)"
              className="h-7 rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-2 text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:border-[var(--hairline-strong)] inline-flex items-center gap-1.5 transition-colors"
            >
              <Command className="h-3 w-3" />
              <span className="hidden lg:inline">Buscar</span>
              <kbd className="hidden sm:inline font-mono text-[10px] text-[var(--ink-subtle)]">
                ⌘K
              </kbd>
            </button>

            {canApproveAccounts(currentUser) && (
              <button
                type="button"
                onClick={toggleGhostMembers}
                title="Ativa ou desativa membros fantasmas com os nomes reais da equipe para demonstração (não altera o banco de dados)"
                className={`h-7 rounded-md border px-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  ghostMembersEnabled
                    ? "border-violet-500/40 bg-violet-500/10 text-violet-400"
                    : "border-[var(--hairline)] bg-transparent text-[var(--ink-subtle)] hover:text-[var(--ink)]"
                }`}
              >
                <Ghost className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {ghostMembersEnabled ? "Fantasmas ON" : "Fantasmas"}
                </span>
              </button>
            )}

            <button
              onClick={toggleMyLabPresence}
              title="Marcar se você está na sala do laboratório agora"
              className={`h-7 rounded-md border px-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                currentUser.inLabNow
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-400"
                  : "border-[var(--hairline)] bg-transparent text-[var(--ink-subtle)] hover:text-[var(--ink)]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  currentUser.inLabNow ? "bg-emerald-400" : "bg-[var(--ink-subtle)]"
                }`}
              />
              <MapPin className="h-3 w-3 hidden sm:inline" />
              <span className="hidden sm:inline">
                {currentUser.inLabNow ? "Na sala" : "Fora"}
              </span>
            </button>

            {!isSupabaseConfigured && (
              <label className="flex items-center gap-1 text-xs">
                <select
                  aria-label="Selecionar usuário de demonstração"
                  value={currentUser.id}
                  onChange={(e) => {
                    switchUser(e.target.value);
                    const nextUser = state.members.find((m) => m.id === e.target.value);
                    if (activeTab === "admin" && nextUser && !canApproveAccounts(nextUser)) {
                      onTabChange("dashboard");
                    }
                  }}
                  className="h-7 rounded-md border border-[var(--hairline)] bg-[var(--surface-1)] px-2 text-xs text-[var(--ink)] focus:outline-none"
                >
                  {approvedMembers
                    .filter((m) => !m.isGhost)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} ({ROLE_META[m.role].label})
                      </option>
                    ))}
                </select>
              </label>
            )}

            <button
              onClick={toggleTheme}
              aria-label="Alternar tema claro e escuro"
              className="h-7 w-7 rounded-md flex items-center justify-center text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors"
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-7 py-6 max-w-[1280px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile PWA Bottom Navigation */}
      <nav
        data-tour="mobile-nav"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--hairline)] bg-[var(--surface-1)]/95 backdrop-blur flex overflow-x-auto px-1 py-1.5 gap-1"
      >
        {allNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`relative shrink-0 min-w-[56px] flex flex-col items-center gap-0.5 px-2 py-1 rounded-md text-[10px] font-medium ${
                active ? "text-blue-400 bg-blue-600/15" : "text-[var(--ink-subtle)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
              {"badge" in item && item.badge ? (
                <span className="absolute -top-0.5 right-1 h-3.5 min-w-3.5 rounded-full bg-amber-500 text-black px-1 text-[9px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Modal 2027: EM BREVE NOVIDADES */}
      {show2027Modal && (
        <div
          onClick={() => setShow2027Modal(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="ZEUS 2027 Em breve novidades"
            className="w-full max-w-md zeus-card zeus-tour-card rounded-2xl border-[1.5px] border-amber-500/50 bg-[var(--surface-1)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--hairline)] bg-amber-500/10">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-amber-300">
                <Rocket className="h-4 w-4 text-amber-400" />
                ZEUS 2027 · PRÓXIMA TEMPORADA
              </div>
              <button
                type="button"
                onClick={() => setShow2027Modal(false)}
                aria-label="Fechar aviso de 2027"
                className="h-7 w-7 rounded-md border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="p-6 text-center space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-[11px] font-mono font-bold tracking-wide text-amber-300">
                LISTA DE MEMBROS AINDA PARA ATUALIZAR
              </div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
                EM BREVE NOVIDADES
              </h2>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                Todos os dados atuais da equipe e do cronograma permanecem organizados no ciclo{" "}
                <strong>ZEUS 2026</strong>. Como alguns membros encerram ciclo e novos integrantes
                vão compor a equipe para 2027, a nova lista oficial de membros e metas da próxima
                temporada ainda será atualizada aqui.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSeason(2026);
                    setShow2027Modal(false);
                  }}
                  className="w-full sm:w-auto zeus-btn rounded-md bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white"
                >
                  Continuar em ZEUS 2026
                </button>
                {canApproveAccounts(currentUser) && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSeason(2027);
                      setShow2027Modal(false);
                    }}
                    className="w-full sm:w-auto rounded-md border border-[var(--hairline-strong)] bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--ink-subtle)] hover:text-[var(--ink)]"
                  >
                    Abrir rascunho 2027 (Liderança)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
