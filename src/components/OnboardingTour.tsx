"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, Sparkles, X } from "lucide-react";
import { useZeus } from "@/lib/store";
import type { NavTab } from "./AppShell";

export const ZEUS_TOUR_STORAGE_KEY = "zeus_onboarding_tour_v1_done";
const ZEUS_TOUR_EVENT = "zeus-onboarding-tour-change";

export function subscribeTourCompleted(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(ZEUS_TOUR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ZEUS_TOUR_EVENT, callback);
  };
}

export function getTourCompletedSnapshot(): boolean {
  try {
    return typeof window !== "undefined" && localStorage.getItem(ZEUS_TOUR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function markTourCompleted(): void {
  try {
    localStorage.setItem(ZEUS_TOUR_STORAGE_KEY, "true");
  } catch {
    // ignore storage errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ZEUS_TOUR_EVENT));
  }
}

interface TourStep {
  id: string;
  tab?: NavTab;
  targetSelector?: string;
  mobileTargetSelector?: string;
  title: string;
  description: string;
  tip: string;
}

function buildTourSteps(isDemoMode: boolean): TourStep[] {
  return [
    {
      id: "welcome",
      tab: "dashboard",
      title: isDemoMode
        ? "Bem-vindo ao Modo Demo da Plataforma"
        : "Bem-vindo à Plataforma Zeus AeroDesign",
      description: isDemoMode
        ? "Você está navegando em um ambiente 100% fictício. Teste filtros, permissões, gráficos e aprovações livremente sem precisar de conta."
        : "Este guia rápido mostra onde fica cada módulo da equipe para você acompanhar sprints, metas, calendário e entregas sem se perder.",
      tip: "Você pode reabrir este tutorial a qualquer momento pelo botão Tutorial no topo.",
    },
    {
      id: "nav",
      tab: "dashboard",
      targetSelector: '[data-tour="sidebar-nav"]',
      mobileTargetSelector: '[data-tour="mobile-nav"]',
      title: "Menu Principal & Divisões",
      description:
        "Aqui você navega entre Visão Geral, Sprints, Divisões Técnicas, Grafo de Impactos, Calendário e os módulos corporativos.",
      tip: "No computador você pode retrair o menu lateral; no celular, use o botão Mais para ver todos os módulos.",
    },
    {
      id: "season",
      tab: "dashboard",
      targetSelector: '[data-tour="season-switcher"]',
      title: "Ciclo 2026 & Novidades 2027",
      description:
        "Todo o cronograma e a equipe deste ano ficam concentrados em 2026. O seletor 2027 já está reservado para o próximo ciclo.",
      tip: "A lista de membros de 2027 ainda será atualizada na virada de temporada.",
    },
    {
      id: "sprints",
      tab: "sprints",
      targetSelector: '[data-tour="sprints-controls"]',
      title: "Sprints, Pop-ups & Filtros de Data",
      description:
        "Por padrão exibimos tudo. Você pode alternar entre Kanban e Lista, filtrar por data ou mês (ex.: 15/03/2026 ou março), ou filtrar pela sua divisão.",
      tip: "Os botões Nova Sprint e Nova Tarefa abrem pop-ups práticos para cadastrar entregas em sequência.",
    },
    {
      id: "areas",
      tab: "areas",
      targetSelector: '[data-tour="areas-grid"]',
      title: "Divisões Técnicas & Pedidos da Coordenação",
      description:
        "Escolha uma das 8 divisões para ver o progresso do relatório, dependências e notas privadas. Há também a aba exclusiva de pedidos de melhoria para a próxima atualização.",
      tip: "Cada cartão usa a cor oficial da divisão para identificação visual rápida.",
    },
    {
      id: "calendar",
      tab: "calendar",
      targetSelector: '[data-tour="calendar-banner"]',
      title: "Calendário & Dia da Competição",
      description:
        "Acompanhe a contagem regressiva até a competição da temporada e navegue pelo mês digitando uma data em 'Ir para data' ou clicando no destaque.",
      tip: "Os dias no calendário exibem os marcos de Sprint, Reuniões e Competição.",
    },
    {
      id: "header",
      tab: "dashboard",
      targetSelector: '[data-tour="header-actions"]',
      title: "Busca Rápida, Presença & Ajuda",
      description:
        "Use Ctrl+K para pular direto para qualquer área, tarefa ou membro, marque 'Na sala' quando estiver presente no laboratório e reabra este Tutorial quando precisar.",
      tip: isDemoMode
        ? "Troque de perfil no seletor do topo para testar permissões de Liderança, Direção e Calouro."
        : "Bom voo! Se quiser rever os passos depois, clique em Tutorial aqui em cima.",
    },
  ];
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function OnboardingTour({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
}) {
  const { isDemoMode } = useZeus();
  const tourSteps = useMemo(() => buildTourSteps(isDemoMode), [isDemoMode]);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

  const safeStepIndex = Math.min(stepIndex, tourSteps.length - 1);
  const step = tourSteps[safeStepIndex];
  const stepTargetSelector = step.targetSelector;
  const stepMobileTargetSelector = step.mobileTargetSelector;

  const finishTour = useCallback(() => {
    markTourCompleted();
    setStepIndex(0);
    setTargetRect(null);
    onClose();
  }, [onClose, setStepIndex]);

  const measureTarget = useCallback(() => {
    if (!open || typeof window === "undefined") return;
    const isMobile = window.innerWidth < 768;
    const selector =
      isMobile && stepMobileTargetSelector ? stepMobileTargetSelector : stepTargetSelector;
    if (!selector) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      setTargetRect(null);
      return;
    }
    const pad = 6;
    setTargetRect({
      top: Math.max(8, rect.top - pad),
      left: Math.max(8, rect.left - pad),
      width: Math.min(window.innerWidth - 16, rect.width + pad * 2),
      height: Math.min(window.innerHeight - 16, rect.height + pad * 2),
    });
  }, [open, stepMobileTargetSelector, stepTargetSelector]);

  useEffect(() => {
    if (!open) return;
    if (step.tab) {
      onNavigate(step.tab);
    }
    const timerA = window.setTimeout(measureTarget, 90);
    const timerB = window.setTimeout(measureTarget, 320);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);
    return () => {
      window.clearTimeout(timerA);
      window.clearTimeout(timerB);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [open, step.tab, onNavigate, measureTarget]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") finishTour();
      if (e.key === "ArrowRight") {
        if (safeStepIndex < tourSteps.length - 1) setStepIndex((i) => i + 1);
        else finishTour();
      }
      if (e.key === "ArrowLeft" && safeStepIndex > 0) {
        setStepIndex((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, safeStepIndex, finishTour, tourSteps.length]);

  if (!open) return null;

  // Position tooltip card near spotlight without clipping off-screen
  let cardStyle: React.CSSProperties | undefined;
  if (targetRect && typeof window !== "undefined") {
    const cardWidth = Math.min(390, window.innerWidth - 32);
    const spaceBelow = window.innerHeight - (targetRect.top + targetRect.height);
    const preferRight =
      targetRect.width < 320 && targetRect.left + targetRect.width + cardWidth + 24 < window.innerWidth;

    if (preferRight) {
      cardStyle = {
        position: "fixed",
        top: Math.min(window.innerHeight - 280, Math.max(16, targetRect.top)),
        left: targetRect.left + targetRect.width + 16,
        width: cardWidth,
      };
    } else if (spaceBelow >= 230) {
      cardStyle = {
        position: "fixed",
        top: targetRect.top + targetRect.height + 14,
        left: Math.min(window.innerWidth - cardWidth - 16, Math.max(16, targetRect.left)),
        width: cardWidth,
      };
    } else {
      cardStyle = {
        position: "fixed",
        top: Math.max(16, targetRect.top - 230),
        left: Math.min(window.innerWidth - cardWidth - 16, Math.max(16, targetRect.left)),
        width: cardWidth,
      };
    }
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial interativo da plataforma Zeus"
    >
      {/* Dimmed backdrop when no target spotlight is active */}
      {!targetRect && (
        <div
          onClick={finishTour}
          className="fixed inset-0 bg-black/72 backdrop-blur-[2px]"
        />
      )}

      {/* Animated Spotlight Ring around highlighted area */}
      {targetRect && (
        <>
          <div onClick={finishTour} className="fixed inset-0" />
          <div
            className="fixed pointer-events-none rounded-xl border-2 border-sky-400 zeus-tour-spotlight"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
          />
        </>
      )}

      {/* Floating Guide Card (inverted contrast: dark card on light theme, white card on dark theme) */}
      <div
        style={cardStyle}
        className={`${
          targetRect
            ? ""
            : "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(430px,calc(100vw-2rem))]"
        } zeus-tour-card rounded-2xl border-[1.5px] bg-zinc-950 text-zinc-50 border-zinc-800 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.65)] dark:bg-white dark:text-zinc-950 dark:border-zinc-200 dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.75)] p-5 space-y-3.5`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/50 bg-sky-500/20 text-sky-300 dark:border-sky-600/35 dark:bg-sky-100 dark:text-sky-700 px-2.5 py-0.5 text-[10px] font-mono font-semibold">
            <Compass className="h-3 w-3" />
            PASSO {safeStepIndex + 1} DE {tourSteps.length}
          </div>
          <button
            type="button"
            onClick={finishTour}
            aria-label="Pular tutorial"
            className="h-7 w-7 rounded-md border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500 dark:border-zinc-300 dark:text-zinc-500 dark:hover:text-zinc-950 dark:hover:border-zinc-400 flex items-center justify-center transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-white dark:text-zinc-950">{step.title}</h3>
          <p className="text-xs text-zinc-300 dark:text-zinc-700 leading-relaxed">
            {step.description}
          </p>
        </div>

        <div className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-[11px] text-amber-200 dark:border-amber-500/40 dark:bg-amber-50 dark:text-amber-900 flex items-start gap-2">
          <Sparkles className="h-3.5 w-3.5 text-amber-400 dark:text-amber-600 shrink-0 mt-0.5" />
          <span>{step.tip}</span>
        </div>

        {/* Step dots */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1">
            {tourSteps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Ir para passo ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeStepIndex
                    ? "w-5 bg-sky-400 dark:bg-blue-600"
                    : "w-1.5 bg-zinc-700 hover:bg-sky-400/60 dark:bg-zinc-300 dark:hover:bg-blue-500/60"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {safeStepIndex > 0 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-700 text-zinc-200 hover:text-white hover:border-zinc-500 dark:border-zinc-300 dark:text-zinc-700 dark:hover:text-zinc-950 dark:hover:border-zinc-400 px-2.5 py-1.5 text-xs transition-colors"
              >
                <ArrowLeft className="h-3 w-3" /> Anterior
              </button>
            ) : (
              <button
                type="button"
                onClick={finishTour}
                className="rounded-md px-2 py-1.5 text-xs text-zinc-400 hover:text-white dark:text-zinc-600 dark:hover:text-zinc-950 transition-colors"
              >
                Pular
              </button>
            )}

            {safeStepIndex < tourSteps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i + 1)}
                className="zeus-btn inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Próximo <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishTour}
                className="zeus-btn inline-flex items-center gap-1 rounded-md bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-zinc-950"
              >
                Concluir tutorial
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
