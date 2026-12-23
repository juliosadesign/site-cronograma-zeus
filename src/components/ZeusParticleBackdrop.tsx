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
      radius: 115,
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

      const sampleW = Math.max(220, Math.min(440, Math.round(targetW / 2.2)));
      const sampleH = Math.max(110, Math.round(sampleW / imgRatio));
      const off = document.createElement("canvas");
      off.width = sampleW;
      off.height = sampleH;
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;

      offCtx.clearRect(0, 0, sampleW, sampleH);
      offCtx.drawImage(logoImg, 0, 0, sampleW, sampleH);
      const { data } = offCtx.getImageData(0, 0, sampleW, sampleH);

      const gap = 2;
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

      const maxParticles = width < 640 ? 2000 : 4800;
      const stride = Math.max(1, Math.ceil(candidates.length / maxParticles));
      const offsetX = (width - targetW) / 2;
      const offsetY = (height - targetH) / 2;

      const next: Particle[] = [];
      for (let i = 0; i < candidates.length; i += stride) {
        const c = candidates[i];
        const ox = offsetX + c.nx * targetW;
        const oy = offsetY + c.ny * targetH;
        next.push({
          ox,
          oy,
          x: reducedMotion ? ox : ox + (Math.random() - 0.5) * 18,
          y: reducedMotion ? oy : oy + (Math.random() - 0.5) * 18,
          vx: 0,
          vy: 0,
          size: width < 640 ? 1.0 + Math.random() * 0.7 : 1.15 + Math.random() * 0.75,
          alpha: (0.5 + c.alpha * 0.45) * (0.78 + Math.random() * 0.22),
          phase: Math.random() * Math.PI * 2,
        });
      }
      particles = next;
    };

    const drawFrame = (timeMs: number) => {
      if (disposed) return;
      const isDark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, width, height);

      // Subtle neutral atmospheric glow behind the particle silhouette
      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.05,
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.5
      );
      if (isDark) {
        glow.addColorStop(0, "rgba(255, 255, 255, 0.06)");
        glow.addColorStop(0.55, "rgba(255, 255, 255, 0.02)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        glow.addColorStop(0, "rgba(15, 23, 42, 0.06)");
        glow.addColorStop(0.55, "rgba(15, 23, 42, 0.02)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const t = timeMs * 0.0012;
      const rSq = pointer.radius * pointer.radius;
      const baseRgb = isDark ? "255, 255, 255" : "15, 23, 42";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedMotion) {
          const driftX = Math.sin(t + p.phase) * 1.0;
          const driftY = Math.cos(t * 0.85 + p.phase) * 1.0;
          const tx = p.ox + driftX;
          const ty = p.oy + driftY;

          // Spring pull back to logo silhouette
          p.vx += (tx - p.x) * 0.068;
          p.vy += (ty - p.y) * 0.068;

          // Controlled mouse repulsion / dispersion
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < rSq && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const force = 1 - dist / pointer.radius;
              const push = force * force * 6.8;
              const nx = dx / dist;
              const ny = dy / dist;
              p.vx += nx * push - ny * push * 0.08;
              p.vy += ny * push + nx * push * 0.08;
            }
          }

          p.vx *= 0.82;
          p.vy *= 0.82;
          p.x += p.vx;
          p.y += p.vy;
        }

        const alpha = isDark ? p.alpha : p.alpha * 0.78;
        ctx.fillStyle = `rgba(${baseRgb}, ${alpha.toFixed(3)})`;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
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
