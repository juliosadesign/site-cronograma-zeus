"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { isChristmasSeason } from "@/lib/domain";

const noopSubscribe = () => () => {};

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
}

const LIGHT_COLORS = [
  "bg-red-500/75 shadow-[0_0_6px_rgba(239,68,68,0.55)]",
  "bg-amber-300/80 shadow-[0_0_6px_rgba(252,211,77,0.55)]",
  "bg-emerald-400/75 shadow-[0_0_6px_rgba(52,211,153,0.5)]",
];

export function ChristmasThemeOverlay() {
  const active = useSyncExternalStore(
    noopSubscribe,
    () => isChristmasSeason(),
    () => false
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    let raf = 0;
    let disposed = false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const flakeCount = width < 640 ? 28 : 46;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.1 + Math.random() * 1.7,
      speedY: 0.28 + Math.random() * 0.45,
      swayAmp: 0.25 + Math.random() * 0.45,
      swaySpeed: 0.0006 + Math.random() * 0.0009,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.3,
    }));

    const draw = (timeMs: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");
      const rgb = isDark ? "255, 255, 255" : "148, 163, 184";

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY;
        f.x += Math.sin(timeMs * f.swaySpeed + f.phase) * f.swayAmp;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        else if (f.x < -6) f.x = width + 6;

        ctx.fillStyle = `rgba(${rgb}, ${(isDark ? f.alpha : f.alpha * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      {/* Subtle holiday lights strip at top edge */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-50 h-[3px] pointer-events-none select-none overflow-hidden"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-white/15" />
        <div className="flex items-start justify-around px-2">
          {Array.from({ length: 24 }, (_, idx) => (
            <span
              key={idx}
              className={`h-[3px] w-[5px] rounded-b-full ${LIGHT_COLORS[idx % LIGHT_COLORS.length]}`}
            />
          ))}
        </div>
      </div>

      {/* Subtle falling snow canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-40 pointer-events-none select-none"
      />
    </>
  );
}
