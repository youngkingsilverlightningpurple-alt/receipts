"use client";

import { useEffect, useRef } from "react";

/* ── AnimatedBackground ──────────────────────────────────────────────
   A living OLED environment: drifting particle field, faint
   constellation lines (truth spreading through the network),
   purple ambient energy, glass atmosphere, film grain.
   Subtle by design — never distracting.                                */

export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let raf = 0;
    let t = 0;

    const mouse = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5 };

    type P = {
      x: number;
      y: number;
      z: number; // depth 0.35–1 → parallax + size + speed
      r: number;
      vx: number;
      vy: number;
      ph: number; // phase for organic drift
      tone: "violet" | "violet-soft" | "gold";
      a: number;
    };

    const baseColor = (p: P): string => {
      if (p.tone === "gold") return "239, 201, 138";
      if (p.tone === "violet-soft") return "167, 139, 250";
      return "124, 92, 255";
    };

    let pts: P[] = [];

    const seed = () => {
      const n = Math.max(34, Math.min(96, Math.floor((w * h) / 24000)));
      pts = Array.from({ length: n }, () => {
        const roll = Math.random();
        const tone: P["tone"] =
          roll < 0.06 ? "gold" : roll < 0.4 ? "violet-soft" : "violet";
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z: 0.35 + Math.random() * 0.65,
          r: 0.6 + Math.random() * 1.7,
          vx: (Math.random() - 0.5) * 0.1,
          vy: -(0.04 + Math.random() * 0.14),
          ph: Math.random() * Math.PI * 2,
          tone,
          a: 0.16 + Math.random() * 0.3,
        };
      });
    };

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = () => {
      t += 0.005;
      // eased mouse parallax
      mouse.sx += (mouse.x - mouse.sx) * 0.03;
      mouse.sy += (mouse.y - mouse.sy) * 0.03;

      ctx.clearRect(0, 0, w, h);

      // constellation lines — truth spreading through the network
      const LINK = 118;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const ax = a.x + (mouse.sx - 0.5) * 22 * a.z;
        const ay = a.y + (mouse.sy - 0.5) * 22 * a.z;
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j];
          if (Math.abs(a.x - b.x) > LINK || Math.abs(a.y - b.y) > LINK) continue;
          const bx = b.x + (mouse.sx - 0.5) * 22 * b.z;
          const by = b.y + (mouse.sy - 0.5) * 22 * b.z;
          const d = Math.hypot(ax - bx, ay - by);
          if (d < LINK) {
            const alpha = (1 - d / LINK) * 0.07;
            ctx.strokeStyle = `rgba(139, 110, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      // particles
      for (const p of pts) {
        p.ph += 0.006;
        p.x += p.vx + Math.sin(p.ph + t * 2) * 0.06;
        p.y += p.vy * (0.4 + p.z);
        if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
        if (p.x < -12) p.x = w + 12;
        if (p.x > w + 12) p.x = -12;

        const px = p.x + (mouse.sx - 0.5) * 26 * p.z;
        const py = p.y + (mouse.sy - 0.5) * 26 * p.z;
        const r = p.r * (0.6 + p.z * 0.8);
        const breathe = 0.75 + Math.sin(p.ph * 3 + t * 4) * 0.25;
        const base = baseColor(p);

        // soft halo
        const haloR = r * 4.2;
        const g = ctx.createRadialGradient(px, py, 0, px, py, haloR);
        g.addColorStop(0, `rgba(${base}, ${(p.a * breathe * 0.5).toFixed(3)})`);
        g.addColorStop(1, `rgba(${base}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, haloR, 0, Math.PI * 2);
        ctx.fill();

        // core
        ctx.fillStyle = `rgba(${base}, ${(p.a * breathe).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    const onMouse = (e: MouseEvent) => {
      mouse.x = e.clientX / window.innerWidth;
      mouse.y = e.clientY / window.innerHeight;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouse);

    if (reduced) {
      draw(); // single static frame
      cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouse);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      {/* ambient energy fields */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(52% 42% at 18% 8%, rgba(124,92,255,0.11), transparent 62%)," +
            "radial-gradient(46% 38% at 86% 88%, rgba(124,92,255,0.075), transparent 60%)," +
            "radial-gradient(24% 20% at 78% 12%, rgba(239,201,138,0.045), transparent 65%)",
        }}
      />
      {/* particle field */}
      <canvas ref={canvasRef} className="animate-bg-in absolute inset-0 h-full w-full" />
      {/* glass atmosphere grain */}
      <div className="grain absolute inset-0" />
    </div>
  );
}
