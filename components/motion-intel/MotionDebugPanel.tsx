"use client";

/* ── Motion Debug Panel · DEMO MODE ONLY ──────────────────────────────
   Developer-only instrument. Never visible in production unless the
   operator explicitly enables it (localStorage flag or ?motion=1).

   Shows what the intelligence is thinking — and lets you switch the
   emotional state instantly to feel how the whole room responds.       */

import { useEffect, useState } from "react";
import { useMotionIntel } from "@/lib/motion-intel/engine";
import type { Emotion } from "@/lib/motion-intel/types";

const EMOTIONS: Emotion[] = [
  "curiosity",
  "tension",
  "resolve",
  "investigation",
  "relief",
  "pride",
  "legacy",
  "identity",
  "exploration",
  "energy",
];

function debugEnabled(): boolean {
  try {
    if (typeof window === "undefined") return false;
    if (new URLSearchParams(window.location.search).get("motion") === "1") {
      window.localStorage.setItem("receipts.motionDebug", "1");
      return true;
    }
    if (window.localStorage.getItem("receipts.motionDebug") === "1") return true;
    if (process.env.NODE_ENV === "development" && window.localStorage.getItem("receipts.motionDebug") === null) {
      return false; // dev is quiet unless asked
    }
    return false;
  } catch {
    return false;
  }
}

export default function MotionDebugPanel() {
  const { snap, continuous, override, setOverride } = useMotionIntel();
  const [on, setOn] = useState(false);
  const [fps, setFps] = useState(60);
  const [focus, setFocus] = useState(0);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    setOn(debugEnabled());
  }, []);

  /* Panel telemetry at 4Hz — it never touches the animation loop. */
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => {
      setFps(continuous.current.fps);
      setFocus(continuous.current.attention.focus);
      setPhase(continuous.current.breathPhase);
    }, 250);
    return () => clearInterval(t);
  }, [on, continuous]);

  if (!on) return null;

  const c = continuous.current;

  const Row = ({ k, v, tone }: { k: string; v: string; tone?: string }) => (
    <div className="flex items-baseline justify-between gap-4">
      <span className="font-mono text-[9px] tracking-[0.18em] text-white/40">{k}</span>
      <span className={`font-mono text-[10.5px] ${tone ?? "text-white/80"}`}>{v}</span>
    </div>
  );

  return (
    <div
      className="glass-deep edge-glow fixed bottom-4 right-4 z-[90] w-[248px] rounded-2xl p-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
      data-motion-debug
    >
      <div className="flex items-center justify-between">
        <p className="font-mono text-[9px] tracking-[0.3em] text-violet-neon/80">MOTION INTELLIGENCE</p>
        <button
          onClick={() => {
            try {
              window.localStorage.removeItem("receipts.motionDebug");
            } catch {}
            setOn(false);
          }}
          className="font-mono text-[9px] tracking-[0.2em] text-white/35 hover:text-white/70"
          aria-label="Close motion debug panel"
        >
          EXIT
        </button>
      </div>

      <div className="mt-3 space-y-1.5">
        <Row k="EMOTION" v={override ?? snap.emotion} tone={override ? "text-gold-soft" : "text-violet-neon"} />
        <Row k="ATMOSPHERE" v={snap.atmosphere} />
        <Row k="PARTICLES" v={`${c.particleMode} · ×${(c.particleDensity * c.perfScale).toFixed(2)}`} />
        <Row k="BREATH" v={`${c.breathPeriod.toFixed(1)}s · ${(phase * 100).toFixed(0)}%`} />
        <Row k="ATTENTION" v={`(${(continuous.current.attention.x * 100).toFixed(0)}, ${(continuous.current.attention.y * 100).toFixed(0)}) · ${focus.toFixed(2)}`} />
        <Row k="TIMELINE ENERGY" v={(snap.language.motionScale * snap.language.glowStrength).toFixed(2)} />
        <Row k="MOTION INTENSITY" v={c.motionScale.toFixed(2)} />
        <Row k="FPS" v={fps.toFixed(0)} tone={fps < 45 ? "text-danger-soft" : fps < 55 ? "text-gold-soft" : "text-white/80"} />
        <Row k="NETWORK" v={snap.networkActivity.toFixed(2)} />
        <Row k="URGENCY" v={snap.urgency.toFixed(2)} />
      </div>

      <div className="rule-dashed mt-3 pt-3">
        <p className="font-mono text-[8.5px] tracking-[0.24em] text-white/35">SWITCH EMOTIONAL STATE</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EMOTIONS.map((e) => (
            <button
              key={e}
              onClick={() => setOverride(override === e ? null : e)}
              className={`rounded-full px-2 py-1 font-mono text-[8.5px] tracking-[0.14em] uppercase transition-colors duration-300 ${
                override === e
                  ? "bg-violet-electric/30 text-white shadow-[inset_0_0_0_1px_rgba(167,139,250,0.6)]"
                  : "bg-white/[0.05] text-white/50 hover:text-white/85"
              }`}
            >
              {e.slice(0, 5)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
