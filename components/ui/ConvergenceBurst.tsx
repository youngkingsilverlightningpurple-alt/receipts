"use client";

import { useEffect, useRef } from "react";

/* ── ConvergenceBurst ────────────────────────────────────────────────
   The signature moment. Particles rush inward and converge at the
   center — reality locking. Runs one ~1.9s sequence when `active`
   flips true, then cleans itself up.                                   */

export default function ConvergenceBurst({
  active,
  tone = "violet",
  className = "",
}: {
  active: boolean;
  tone?: "violet" | "gold";
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      /* stillness honors the request before the first frame — no flash */
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let raf = 0;

    const base = tone === "gold" ? [247, 220, 171] : [167, 139, 250];
    const base2 = tone === "gold" ? [239, 201, 138] : [124, 92, 255];

    type P = {
      // start on an ellipse around center
      ang: number;
      dist: number;
      sx: number;
      sy: number;
      r: number;
      delay: number;
      toneIdx: number;
    };

    let pts: P[] = [];

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const cx = () => w / 2;
    const cy = () => h / 2;
    const R = Math.max(w, h) * 0.62;

    pts = Array.from({ length: 110 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const dist = R * (0.35 + Math.random() * 0.75);
      return {
        ang,
        dist,
        sx: cx() + Math.cos(ang) * dist,
        sy: cy() + Math.sin(ang) * dist * 0.72,
        r: 0.7 + Math.random() * 1.8,
        delay: Math.random() * 0.45,
        toneIdx: Math.random() < 0.55 ? 0 : 1,
      };
    });

    const start = performance.now();
    const DUR = 1900;

    /* Halo sprites — one pre-rendered radial gradient per tone. The old
       loop allocated up to 110 gradients per frame; two tiny canvases
       make the burst paint-cheap at any particle count. */
    const SPR = 64;
    const sprites = [base, base2].map((col) => {
      const s = document.createElement("canvas");
      s.width = SPR * 2;
      s.height = SPR * 2;
      const sc = s.getContext("2d");
      if (sc) {
        const g = sc.createRadialGradient(SPR, SPR, 0, SPR, SPR, SPR);
        g.addColorStop(0, `rgba(${col.join(",")}, 0.55)`);
        g.addColorStop(1, `rgba(${col.join(",")}, 0)`);
        sc.fillStyle = g;
        sc.fillRect(0, 0, SPR * 2, SPR * 2);
      }
      return s;
    });

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      const ease = (x: number) => 1 - Math.pow(1 - x, 3); // expo-out

      let alive = 0;
      for (const p of pts) {
        const lt = Math.min(Math.max((t - p.delay) / 1.15, 0), 1);
        if (lt <= 0) { alive++; continue; }
        if (lt >= 1) continue;
        alive++;

        const e = ease(lt);
        const x = p.sx + (cx() - p.sx) * e;
        const y = p.sy + (cy() - p.sy) * e;
        const fade = Math.sin(Math.min(lt * 1.15, 1) * Math.PI);
        const col = p.toneIdx ? base : base2;
        const alpha = (0.85 * fade).toFixed(3);
        const r = p.r * (1 - e * 0.55);

        // halo — sprite blit, no per-frame gradient allocation
        const haloR = r * 5;
        ctx.globalAlpha = Math.min(1, fade * 1.55);
        ctx.drawImage(sprites[p.toneIdx], x - haloR, y - haloR, haloR * 2, haloR * 2);
        ctx.globalAlpha = 1;

        ctx.fillStyle = `rgba(${col.join(",")}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // expanding light ring near the end of convergence
      const ringT = Math.min(Math.max((t - 0.9) / 1.0, 0), 1);
      if (ringT > 0 && ringT < 1) {
        const rr = 10 + ringT * Math.max(w, h) * 0.34;
        const ra = (1 - ringT) * 0.5;
        ctx.strokeStyle = `rgba(${base.join(",")}, ${ra.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx(), cy(), rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (t < DUR / 1000 && alive > 0 && !reduced) {
        raf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [active, tone]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
