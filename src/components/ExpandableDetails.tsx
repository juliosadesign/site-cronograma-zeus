"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Progressive-disclosure block for cards ("Detalhes v").
 * Keeps the card surface scannable upfront and reveals secondary prose,
 * metadata, links, and dependencies only on demand.
 */
export function ExpandableDetails({
  label = "Detalhes",
  openLabel = "Ocultar detalhes",
  summaryHint,
  defaultOpen = false,
  className = "",
  children,
}: {
  label?: string;
  openLabel?: string;
  summaryHint?: string;
  defaultOpen?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="group inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer select-none"
      >
        <span className="underline decoration-[var(--hairline-strong)] underline-offset-4 group-hover:decoration-[var(--ink)]">
          {open ? openLabel : label}
        </span>
        {!open && summaryHint && (
          <span className="text-[10px] text-[var(--ink-subtle)] font-normal">
            · {summaryHint}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--ink-subtle)] group-hover:text-[var(--ink)] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          style={{ transitionTimingFunction: "var(--ease-out)" }}
        />
      </button>

      <div
        id={panelId}
        className="grid transition-[grid-template-rows,opacity] duration-200"
        style={{
          gridTemplateRows: open ? "1fr" : "0fr",
          opacity: open ? 1 : 0,
          transitionTimingFunction: "var(--ease-out)",
        }}
      >
        <div className="overflow-hidden">
          {open && (
            <div className="mt-2.5 pt-2.5 border-t border-[var(--hairline)] space-y-2">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
