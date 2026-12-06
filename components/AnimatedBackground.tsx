"use client";

import { useEffect, useRef } from "react";
import { useMotionIntel } from "@/lib/motion-intel/engine";

/* ── AnimatedBackground ──────────────────────────────────────────────
   A living OLED environment: drifting particle field, faint
   constellation lines (truth spreading through the network),
   purple ambient energy, glass atmosphere, film grain.
   Subtle by design — never distracting.

   Phase 5 · PARTICLE INTELLIGENCE: the field is no longer decorative.
   Particles now KNOW market state, user focus, resolution stage,
   pointer movement, scroll velocity, network activity and truth
   intensity — through the Motion Intelligence Engine's continuous
   channel. Behavior emerges from state, never timers:

     drift        ambient — slow, upward, independent
     orbit        negotiation — particles orbit both sides
     converge     agreement — gravity toward the meet point
     calm         resolution — the room becomes nearly still
     crystallize  receipt — particles lock into a quiet lattice
     ascend       wall — preserved memories drifting upward

   Warmth shifts the room's light from violet night to museum gold.
   Density, glow, fog and link brightness all follow the atmosphere.
   Auto-degrades under load; sleeps when the tab is hidden.            */

export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { continuous } = useMotionIntel();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mqReduced.matches;
    let running = false;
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
      lx: number; // lattice home (crystallize)
      ly: number;
    };

    const baseColor = (p: P, warmth: number): string => {
      if (p.tone === "gold") return "239, 201, 138";
      /* warmth: violet night → museum gold, per-particle, partial */
      const g = p.tone === "violet-soft" ? 139 : 92;
      const warmed = Math.round(g + (201 - g) * warmth * (p.z > 0.6 ? 0.55 : 0.3));
      if (p.tone === "violet-soft") return `167, ${warmed}, 250`;
      return `124, ${warmed}, 255`;
    };

    let pts: P[] = [];

    /* halo sprites — one pre-rendered radial gradient per (tone, warmth
       bucket). The room's warmth still tint them (warmth animates slowly,
       so the tiny buckets are invisible), but per-frame gradient
       allocation — up to ~96 objects every frame — is gone. */
    const sprites = new Map<string, HTMLCanvasElement>();
    const haloSprite = (tone: P["tone"], zHigh: boolean, warmth: number): HTMLCanvasElement => {
      const eff = warmth * (zHigh ? 0.55 : 0.3);
      const key = `${tone}:${zHigh ? 1 : 0}:${Math.round(eff * 24)}`;
      let s = sprites.get(key);
      if (!s) {
        const R = 64;
        s = document.createElement("canvas");
        s.width = R * 2;
        s.height = R * 2;
        const sc = s.getContext("2d");
        if (sc) {
          const color = baseColor({ tone, z: zHigh ? 1 : 0.4 } as P, eff);
          const g = sc.createRadialGradient(R, R, 0, R, R, R);
          g.addColorStop(0, `rgba(${color}, 0.5)`);
          g.addColorStop(1, `rgba(${color}, 0)`);
          sc.fillStyle = g;
          sc.fillRect(0, 0, R * 2, R * 2);
        }
        sprites.set(key, s);
        if (sprites.size > 32) sprites.clear();
      }
      return s;
    };

    const seed = () => {
      const n = Math.max(34, Math.min(96, Math.floor((w * h) / 24000)));
      const cols = Math.ceil(Math.sqrt(n * (w / Math.max(h, 1))));
      const rows = Math.ceil(n / Math.max(cols, 1));
      pts = Array.from({ length: n }, (_, i) => {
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
          lx: ((i % Math.max(cols, 1)) + 0.5) * (w / Math.max(cols, 1)),
          ly: (Math.floor(i / Math.max(cols, 1)) + 0.5) * (h / Math.max(rows, 1)),
        };
      });
    };

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // re-read: zoom & monitor moves
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = () => {
      const intel = continuous.current;
      const hiddenNow = intel.hidden;
      t += 0.005;

      // eased mouse parallax — attention sharpened rooms lean closer
      mouse.sx += (mouse.x - mouse.sx) * 0.03;
      mouse.sy += (mouse.y - mouse.sy) * 0.03;

      ctx.clearRect(0, 0, w, h);

      /* presence — density emerges from atmosphere + performance +
         battery. Particles never pop; they fade in and out softly. */
      const density = Math.min(1.25, intel.particleDensity * intel.perfScale * intel.batteryScale);
      const n = pts.length;
      const present = (i: number): number => {
        const slot = i / Math.max(n - 1, 1);
        const edge = 0.14;
        const v = (density - slot) / edge;
        return Math.max(0, Math.min(1, v));
      };

      const focus = intel.attention.focus;
      const scrollE = intel.attention.scrollEnergy;
      const warmth = intel.warmth;
      const mode = intel.particleMode;
      const speedScale = (0.35 + intel.motionScale * 0.65) * intel.perfScale;

      // constellation lines — truth spreading through the network
      const linkBase = 118 * (0.82 + intel.linkBrightness * 0.18);
      const LINK = linkBase * (1 - focus * 0.08);
      const linkAmp = intel.linkBrightness * (1 - intel.fogDepth * 0.18);
      if (linkAmp > 0.05 && !hiddenNow) {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const pa = present(i);
          if (pa < 0.05) continue;
          const ax = a.x + (mouse.sx - 0.5) * 22 * a.z;
          const ay = a.y + (mouse.sy - 0.5) * 22 * a.z;
          for (let j = i + 1; j < pts.length; j++) {
            const b = pts[j];
            const pb = present(j);
            if (pb < 0.05) continue;
            if (Math.abs(a.x - b.x) > LINK || Math.abs(a.y - b.y) > LINK) continue;
            const bx = b.x + (mouse.sx - 0.5) * 22 * b.z;
            const by = b.y + (mouse.sy - 0.5) * 22 * b.z;
            const d = Math.hypot(ax - bx, ay - by);
            if (d < LINK) {
              const alpha = (1 - d / LINK) * 0.07 * pa * pb * linkAmp;
              ctx.strokeStyle = `rgba(139, 110, 255, ${alpha.toFixed(3)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
            }
          }
        }
      }

      /* attractors for orbit (both sides of an argument) and converge
         (the meet point where two opinions agree) */
      const cx = w / 2;
      const cy = h / 2;
      const orbitL = { x: cx - w * 0.18, y: cy };
      const orbitR = { x: cx + w * 0.18, y: cy };

      // particles
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const pa = present(i);
        if (pa < 0.01) continue;
        p.ph += 0.006;

        /* ── behavior emerges from state ── */
        if (mode === "orbit") {
          // negotiation: particles take sides and orbit their principal
          const home = p.x < cx ? orbitL : orbitR;
          const dx = p.x - home.x;
          const dy = p.y - home.y;
          const dist = Math.max(40, Math.hypot(dx, dy));
          const tangentX = -dy / dist;
          const tangentY = dx / dist;
          const pull = 0.012 * speedScale * (0.7 + focus * 0.6);
          p.vx += (tangentX * 0.09 - (dx / dist) * (dist - 110) * 0.0011) * pull * 8;
          p.vy += (tangentY * 0.09 - (dy / dist) * (dist - 110) * 0.0011) * pull * 8;
          p.vx = Math.max(-0.9, Math.min(0.9, p.vx));
          p.vy = Math.max(-0.9, Math.min(0.9, p.vy));
          p.x += p.vx * speedScale;
          p.y += p.vy * speedScale;
        } else if (mode === "converge") {
          // agreement: gravity toward the meet point, softly damped
          const dx = cx - p.x;
          const dy = cy - p.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const pull = 0.05 * speedScale * (0.6 + focus * 0.8);
          p.x += (dx / dist) * pull * (dist / 240);
          p.y += (dy / dist) * pull * (dist / 240) - 0.02 * speedScale;
        } else if (mode === "calm") {
          // resolution: nearly still — only the breath of phase remains
          p.x += p.vx * 0.12 * speedScale + Math.sin(p.ph + t * 2) * 0.012;
          p.y += p.vy * 0.1 * speedScale;
        } else if (mode === "crystallize") {
          // receipt: particles seek their lattice home and hold it
          const dx = p.lx - p.x;
          const dy = p.ly - p.y;
          p.x += dx * 0.045 * speedScale + Math.sin(p.ph * 3 + t * 4) * 0.01;
          p.y += dy * 0.045 * speedScale + Math.cos(p.ph * 2 + t * 3) * 0.01;
        } else if (mode === "ascend") {
          // wall: preserved memories drifting upward
          p.x += p.vx * 0.3 * speedScale + Math.sin(p.ph + t) * 0.02;
          p.y -= (0.16 + p.z * 0.22) * speedScale;
        } else {
          // drift — the ambient resting field (original behavior)
          p.x += p.vx + Math.sin(p.ph + t * 2) * 0.06;
          p.y += p.vy * (0.4 + p.z) * speedScale;
        }

        if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
        if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; }
        if (p.x < -12) p.x = w + 12;
        if (p.x > w + 12) p.x = -12;

        const px = p.x + (mouse.sx - 0.5) * 26 * p.z;
        const py = p.y + (mouse.sy - 0.5) * 26 * p.z;
        const r = p.r * (0.6 + p.z * 0.8);
        const breathe = 0.75 + Math.sin(p.ph * 3 + t * 4) * 0.25;
        const base = baseColor(p, warmth);
        const alpha = p.a * breathe * pa * (0.75 + intel.glowStrength * 0.35) * (intel.reduced ? 0.7 : 1);

        // soft halo — blitted sprite, zero per-frame allocation
        const haloR = r * 4.2;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(
          haloSprite(p.tone, p.z > 0.6, warmth),
          px - haloR,
          py - haloR,
          haloR * 2,
          haloR * 2,
        );
        ctx.globalAlpha = 1;

        // core
        ctx.fillStyle = `rgba(${base}, ${alpha.toFixed(3)})`;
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

    const start = () => {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const drawOne = () => {
      draw(); // single static frame — stillness, not death
      cancelAnimationFrame(raf);
      running = false;
    };
    const onReducedChange = () => {
      reduced = mqReduced.matches;
      if (reduced) {
        stop();
        drawOne();
      } else {
        start();
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouse);
    mqReduced.addEventListener?.("change", onReducedChange);

    if (reduced) drawOne();
    else start();

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouse);
      mqReduced.removeEventListener?.("change", onReducedChange);
    };
  }, [continuous]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      {/* ambient energy fields — fog depth follows the atmosphere */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(52% 42% at 18% 8%, rgba(124,92,255,0.11), transparent 62%)," +
            "radial-gradient(46% 38% at 86% 88%, rgba(124,92,255,0.075), transparent 60%)," +
            "radial-gradient(24% 20% at 78% 12%, rgba(239,201,138,0.045), transparent 65%)",
          opacity: "calc(0.9 * var(--fog-depth, 1))",
        }}
      />
      {/* warmth — the room's light shifts from violet night to museum gold */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 30%, rgba(239,201,138,0.10), transparent 68%)",
          opacity: "calc(var(--atmo-warm, 0.1) * 0.55)",
        }}
      />
      {/* particle field — now intelligent */}
      <canvas ref={canvasRef} className="animate-bg-in absolute inset-0 h-full w-full" />
      {/* glass atmosphere grain */}
      <div className="grain absolute inset-0" />
    </div>
  );
}
