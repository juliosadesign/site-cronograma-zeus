"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Clock, LogOut, PlayCircle, Plus, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { AREA_ROLE_META, getAreaMeta, isChristmasSeason, ZEUS_AREAS } from "@/lib/domain";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useZeus } from "@/lib/store";
import type { AreaMembership, AreaRole, Role } from "@/lib/types";
import { ZeusLogo } from "./ZeusLogo";
import { ZeusParticleBackdrop } from "./ZeusParticleBackdrop";

const noopSubscribe = () => () => {};

export function AuthGate({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    isDemoMode,
    enterDemoMode,
    authLoading,
    sessionUser,
    needsOnboarding,
    authError,
    refreshRemote,
    signOut,
    completeOnboarding,
  } = useZeus();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  // Multi-area membership builder (choose Area first -> choose Role in that Area)
  const [selectedAreaId, setSelectedAreaId] = useState<string>("aerodinamica");
  const [selectedAreaRole, setSelectedAreaRole] = useState<AreaRole>("calouro");
  const [areaMemberships, setAreaMemberships] = useState<AreaMembership[]>([
    { areaId: "aerodinamica", role: "calouro" },
  ]);
  const [globalLeadership, setGlobalLeadership] = useState<"none" | "cocapitao" | "capitao" | "desenvolvedor">("none");

  const [localMsg, setLocalMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const christmasActive = useSyncExternalStore(
    noopSubscribe,
    () => isChristmasSeason(),
    () => false
  );

  if (isDemoMode || !isSupabaseConfigured || !supabase) {
    return <>{children}</>;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--canvas)] text-[var(--ink)]">
        <div className="flex flex-col items-center gap-3 text-sm text-[var(--ink-subtle)]">
          <ZeusLogo
            size="lg"
            priority
            className="h-10 w-auto animate-pulse"
          />
          <span>Conectando à Equipe Zeus AeroDesign...</span>
        </div>
      </div>
    );
  }

  const handleGoogleLogin = async () => {
    setBusy(true);
    setLocalMsg(null);
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setLocalMsg(error.message);
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setBusy(true);
    setLocalMsg(null);

    if (mode === "login") {
      const { error } = await supabase!.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) setLocalMsg(error.message);
    } else {
      const { data, error } = await supabase!.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (error) {
        setLocalMsg(error.message);
      } else if (!data.session) {
        setLocalMsg("Cadastro criado! Confirme o link enviado ao seu e-mail para entrar.");
      }
    }
    setBusy(false);
  };

  const handleAddMembership = () => {
    setAreaMemberships((prev) => {
      const exists = prev.some((m) => m.areaId === selectedAreaId);
      if (exists) {
        return prev.map((m) =>
          m.areaId === selectedAreaId ? { areaId: selectedAreaId, role: selectedAreaRole } : m
        );
      }
      return [...prev, { areaId: selectedAreaId, role: selectedAreaRole }];
    });
  };

  const deriveRequestedRole = (): Role => {
    if (globalLeadership !== "none") return globalLeadership;
    if (areaMemberships.some((m) => m.role === "diretor")) return "diretor";
    if (areaMemberships.some((m) => m.role === "efetivado")) return "efetivado";
    return "calouro";
  };

  if (!sessionUser) {
    return (
      <div className="relative min-h-screen overflow-hidden flex items-center justify-center p-5 bg-[var(--canvas)] text-[var(--ink)] zeus-hud-grid">
        <ZeusParticleBackdrop />

        <div className="relative z-10 zeus-tab-enter w-full max-w-[404px] rounded-xl p-7 space-y-5 bg-[var(--surface-1)]/68 dark:bg-[#0d1018]/58 backdrop-blur-md border border-[var(--hairline-strong)]/70 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.65)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--ink-subtle)]">
                UEMA · SAE Brasil
              </span>
              <span className="font-mono text-[10px] text-[var(--ink-subtle)]">
                {christmasActive ? "2026 · Feliz Natal" : "2026"}
              </span>
            </div>
            <div className={christmasActive ? "pt-2" : undefined}>
              <ZeusLogo size="lg" priority className="h-12 w-auto" />
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              Painel operacional de engenharia e entregas.
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleLogin}
            className="w-full h-9 rounded-md border border-[var(--hairline-strong)]/90 bg-[var(--surface-2)]/75 hover:bg-[var(--surface-1)]/90 text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            Continuar com Google
          </button>

          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--ink-subtle)] font-mono">
            <span className="h-px flex-1 bg-[var(--hairline)]/90" />
            e-mail
            <span className="h-px flex-1 bg-[var(--hairline)]/90" />
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-md border border-[var(--hairline)]/90 bg-[var(--surface-2)]/65 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`py-1.5 rounded font-medium transition-colors ${
                mode === "login"
                  ? "bg-[var(--surface-1)]/90 text-[var(--ink)]"
                  : "text-[var(--ink-subtle)] hover:text-[var(--ink)]"
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`py-1.5 rounded font-medium transition-colors ${
                mode === "signup"
                  ? "bg-[var(--surface-1)]/90 text-[var(--ink)]"
                  : "text-[var(--ink-subtle)] hover:text-[var(--ink)]"
              }`}
            >
              Criar Conta
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3">
            {mode === "signup" && (
              <input
                type="text"
                placeholder="Nome completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-9 rounded-md border border-[var(--hairline-strong)]/80 bg-[var(--surface-2)]/70 px-3 text-xs backdrop-blur-xs"
              />
            )}
            <input
              type="email"
              placeholder="Seu e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-9 rounded-md border border-[var(--hairline-strong)]/80 bg-[var(--surface-2)]/70 px-3 text-xs backdrop-blur-xs"
            />
            <input
              type="password"
              placeholder="Senha (mín. 6 caracteres)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-9 rounded-md border border-[var(--hairline-strong)]/80 bg-[var(--surface-2)]/70 px-3 text-xs backdrop-blur-xs"
            />
            {(localMsg || authError) && (
              <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
                {localMsg || authError}
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full h-9 rounded-md bg-[var(--ink)] text-[var(--canvas)] hover:opacity-90 text-xs font-semibold transition-opacity disabled:opacity-50"
            >
              {mode === "login" ? "Entrar na plataforma" : "Cadastrar"}
            </button>
          </form>

          <div className="pt-3 border-t border-[var(--hairline)]/80 space-y-1.5 text-center">
            <button
              type="button"
              onClick={enterDemoMode}
              className="zeus-btn w-full h-9 rounded-md border border-sky-400/45 bg-sky-500/12 hover:bg-sky-500/20 text-sky-600 dark:text-sky-300 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Explorar Modo Demo
            </button>
            <p className="text-[10px] text-[var(--ink-subtle)]">
              Ambiente interativo com dados 100% fictícios — sem necessidade de conta.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (needsOnboarding) {
    const defaultName =
      String(sessionUser.user_metadata?.full_name ?? sessionUser.email ?? "").split("@")[0];
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--canvas)] text-[var(--ink)]">
        <div className="zeus-card zeus-tab-enter w-full max-w-xl rounded-2xl p-6 space-y-4">
          <div>
            <h1 className="text-lg font-semibold">Complete seu cadastro na Zeus</h1>
            <p className="text-xs text-[var(--ink-subtle)] mt-1">
              Escolha primeiro a <strong>área</strong> e depois a sua <strong>função nela</strong> (ex.: Diretor em uma área e Efetivado em outra). Você pode adicionar quantos vínculos quiser.
            </p>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              await completeOnboarding({
                fullName: fullName.trim() || defaultName,
                requestedRole: deriveRequestedRole(),
                areaMemberships,
              });
              setBusy(false);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-[11px] text-[var(--ink-subtle)] mb-1">Nome completo</label>
              <input
                type="text"
                placeholder={defaultName || "Seu nome completo"}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface-2)] px-3 text-xs"
              />
            </div>

            {/* Step 1 -> Area, Step 2 -> Role in that Area */}
            <div className="rounded-xl border border-[var(--hairline-strong)] bg-[var(--surface-2)]/60 p-3.5 space-y-3">
              <div className="text-xs font-semibold">Vínculos por Área (Área → Função)</div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  value={selectedAreaId}
                  onChange={(e) => setSelectedAreaId(e.target.value)}
                  className="sm:col-span-5 h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface-1)] px-2.5 text-xs"
                >
                  <optgroup label={`Áreas Técnicas (${ZEUS_AREAS.filter((a) => a.category === "technical").length})`}>
                    {ZEUS_AREAS.filter((a) => a.category === "technical").map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.shortCode} · {a.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Corporativo / Empresarial (3)">
                    {ZEUS_AREAS.filter((a) => a.category === "corporate").map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.shortCode} · {a.name}
                      </option>
                    ))}
                  </optgroup>
                </select>

                <select
                  value={selectedAreaRole}
                  onChange={(e) => setSelectedAreaRole(e.target.value as AreaRole)}
                  className="sm:col-span-4 h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface-1)] px-2.5 text-xs"
                >
                  <option value="calouro">Calouro na área</option>
                  <option value="efetivado">Efetivado na área</option>
                  <option value="diretor">Diretor desta área</option>
                </select>

                <button
                  type="button"
                  onClick={handleAddMembership}
                  className="sm:col-span-3 h-9 inline-flex items-center justify-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 px-3 text-xs font-semibold text-zinc-950"
                >
                  <Plus className="h-3.5 w-3.5" /> Adicionar
                </button>
              </div>

              <div className="space-y-1.5">
                {areaMemberships.map((m) => {
                  const area = getAreaMeta(m.areaId);
                  return (
                    <div
                      key={m.areaId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] px-2.5 py-1.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: area.colorHex }}
                        />
                        <span className="font-mono text-[10px] text-[var(--ink-subtle)]">{area.shortCode}</span>
                        <span className="font-medium truncate">{area.name}</span>
                        <span className="text-[11px] text-amber-400 font-medium">
                          · {AREA_ROLE_META[m.role].label}
                        </span>
                      </div>
                      {areaMemberships.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setAreaMemberships((prev) => prev.filter((x) => x.areaId !== m.areaId))
                          }
                          className="text-[var(--ink-subtle)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[var(--ink-subtle)] mb-1">
                Cargo de liderança global (opcional)
              </label>
              <select
                value={globalLeadership}
                onChange={(e) =>
                  setGlobalLeadership(
                    e.target.value as "none" | "cocapitao" | "capitao" | "desenvolvedor"
                  )
                }
                className="w-full h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface-2)] px-3 text-xs"
              >
                <option value="none">Sem cargo global (atuar somente pelas áreas acima)</option>
                <option value="cocapitao">Co-Capitão</option>
                <option value="capitao">Capitão</option>
                <option value="desenvolvedor">Desenvolvedor</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1 text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)]"
              >
                <LogOut className="h-3.5 w-3.5" /> Sair
              </button>
              <button
                type="submit"
                disabled={busy}
                className="zeus-btn rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Enviar solicitação
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (currentUser.accountStatus !== "approved") {
    const rejected = currentUser.accountStatus === "rejected";
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--canvas)] text-[var(--ink)]">
        <div className="zeus-card zeus-tab-enter w-full max-w-md rounded-2xl p-6 text-center space-y-4">
          {rejected ? (
            <ShieldAlert className="h-8 w-8 text-rose-500 mx-auto" />
          ) : (
            <Clock className="h-8 w-8 text-amber-500 mx-auto" />
          )}
          <h1 className="text-base font-semibold">
            {rejected ? "Cadastro não aprovado" : "Aguardando aprovação da liderança"}
          </h1>
          <p className="text-xs text-[var(--ink-subtle)]">
            {rejected
              ? "Converse com um Capitão ou com o Desenvolvedor da Zeus AeroDesign."
              : "Seu pedido já está na fila do Desenvolvedor e dos Capitães para confirmar sua patente e funções por área."}
          </p>
          <div className="flex justify-center gap-2">
            <button
              onClick={() => void refreshRemote()}
              className="zeus-btn inline-flex items-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface-2)] px-3 py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Atualizar status
            </button>
            <button
              onClick={() => void signOut()}
              className="zeus-btn inline-flex items-center gap-1.5 rounded-lg border border-[var(--hairline)] px-3 py-1.5 text-xs text-[var(--ink-subtle)]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sair
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
