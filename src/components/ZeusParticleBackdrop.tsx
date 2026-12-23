"use client";

import { useEffect, useRef } from "react";

interface Particle {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  tint: "primary" | "cyan" | "amber";
  phase: number;
}

export function ZeusParticleBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let particles: Particle[] = [];
    let logoImg: HTMLImageElement | null = null;
    let disposed = false;

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      radius: 155,
    };

    const buildParticles = () => {
      if (!logoImg || !logoImg.naturalWidth || !logoImg.naturalHeight) return;

      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Large centered logo footprint filling the login backdrop
      const maxLogoWidth = Math.min(width * 0.88, 1020);
      const maxLogoHeight = Math.min(height * 0.72, 540);
      const imgRatio = logoImg.naturalWidth / logoImg.naturalHeight;
      let targetW = maxLogoWidth;
      let targetH = targetW / imgRatio;
      if (targetH > maxLogoHeight) {
        targetH = maxLogoHeight;
        targetW = targetH * imgRatio;
      }

      const sampleW = Math.max(180, Math.min(340, Math.round(targetW / 3)));
      const sampleH = Math.max(90, Math.round(sampleW / imgRatio));
      const off = document.createElement("canvas");
      off.width = sampleW;
      off.height = sampleH;
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;

      offCtx.clearRect(0, 0, sampleW, sampleH);
      offCtx.drawImage(logoImg, 0, 0, sampleW, sampleH);
      const { data } = offCtx.getImageData(0, 0, sampleW, sampleH);

      const gap = width < 640 ? 4 : 3;
      const candidates: Array<{ nx: number; ny: number; alpha: number }> = [];
      for (let y = 0; y < sampleH; y += gap) {
        for (let x = 0; x < sampleW; x += gap) {
          const idx = (y * sampleW + x) * 4;
          const a = data[idx + 3];
          if (a > 55) {
            candidates.push({
              nx: x / sampleW,
              ny: y / sampleH,
              alpha: a / 255,
            });
          }
        }
      }

      const maxParticles = width < 640 ? 950 : 2100;
      const stride = Math.max(1, Math.ceil(candidates.length / maxParticles));
      const offsetX = (width - targetW) / 2;
      const offsetY = (height - targetH) / 2;

      const next: Particle[] = [];
      for (let i = 0; i < candidates.length; i += stride) {
        const c = candidates[i];
        const ox = offsetX + c.nx * targetW;
        const oy = offsetY + c.ny * targetH;
        const r = Math.random();
        const tint: Particle["tint"] =
          r < 0.72 ? "primary" : r < 0.9 ? "cyan" : "amber";
        next.push({
          ox,
          oy,
          x: reducedMotion ? ox : ox + (Math.random() - 0.5) * 32,
          y: reducedMotion ? oy : oy + (Math.random() - 0.5) * 32,
          vx: 0,
          vy: 0,
          size: width < 640 ? 1.5 + Math.random() * 1.1 : 1.7 + Math.random() * 1.35,
          alpha: (0.42 + c.alpha * 0.5) * (0.72 + Math.random() * 0.28),
          tint,
          phase: Math.random() * Math.PI * 2,
        });
      }
      particles = next;
    };

    const drawFrame = (timeMs: number) => {
      if (disposed) return;
      const isDark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric glow behind the particle silhouette
      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.05,
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.52
      );
      if (isDark) {
        glow.addColorStop(0, "rgba(56, 189, 248, 0.10)");
        glow.addColorStop(0.55, "rgba(245, 158, 11, 0.035)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        glow.addColorStop(0, "rgba(37, 99, 235, 0.09)");
        glow.addColorStop(0.55, "rgba(217, 119, 6, 0.03)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const t = timeMs * 0.0012;
      const rSq = pointer.radius * pointer.radius;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedMotion) {
          const driftX = Math.sin(t + p.phase) * 1.6;
          const driftY = Math.cos(t * 0.85 + p.phase) * 1.6;
          const tx = p.ox + driftX;
          const ty = p.oy + driftY;

          // Spring pull back to logo silhouette
          p.vx += (tx - p.x) * 0.045;
          p.vy += (ty - p.y) * 0.045;

          // Mouse repulsion / dispersion
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < rSq && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / pointer.radius);
              const push = force * force * 14.5;
              const nx = dx / dist;
              const ny = dy / dist;
              // Radial scatter + slight swirl so it feels airy/aerodynamic
              p.vx += nx * push - ny * push * 0.16;
              p.vy += ny * push + nx * push * 0.16;
            }
          }

          p.vx *= 0.84;
          p.vy *= 0.84;
          p.x += p.vx;
          p.y += p.vy;
        }

        const disp = Math.hypot(p.x - p.ox, p.y - p.oy);
        const boost = Math.min(1, disp / 90);
        const alpha = Math.min(1, p.alpha + boost * 0.25);

        if (isDark) {
          if (p.tint === "amber" || boost > 0.55) {
            ctx.fillStyle = `rgba(251, 191, 36, ${alpha.toFixed(3)})`;
          } else if (p.tint === "cyan" || boost > 0.22) {
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(241, 245, 249, ${alpha.toFixed(3)})`;
          }
        } else {
          if (p.tint === "amber" || boost > 0.55) {
            ctx.fillStyle = `rgba(217, 119, 6, ${(alpha * 0.85).toFixed(3)})`;
          } else if (p.tint === "cyan" || boost > 0.22) {
            ctx.fillStyle = `rgba(2, 132, 199, ${(alpha * 0.85).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(15, 23, 42, ${(alpha * 0.72).toFixed(3)})`;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + boost * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    const img = new window.Image();
    img.src = "/zeus-logo.png";
    img.onload = () => {
      if (disposed) return;
      logoImg = img;
      buildParticles();
      if (reducedMotion) {
        drawFrame(0);
      } else {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        buildParticles();
        if (reducedMotion) drawFrame(0);
      }, 120);
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleBlur = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("blur", handleBlur);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
