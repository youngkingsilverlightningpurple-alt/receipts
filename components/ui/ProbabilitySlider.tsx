"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { animate } from "framer-motion";
import { EASE } from "@/lib/motion";

/* ── ProbabilitySlider ───────────────────────────────────────────────
   Drag-to-price control. The number glides to its target with a
   confident ease; the track fill follows.                              */

export default function ProbabilitySlider({
  value,
  onChange,
  disabled = false,
  tone = "violet",
  max = 100,
  ariaLabel = "Probability",
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  tone?: "violet" | "gold";
  max?: number;
  ariaLabel?: string;
}) {
  const [display, setDisplay] = useState(value);
  const first = useRef(true);

  useEffect(() => {
    const controls = animate(display, value, {
      duration: first.current ? 0 : 0.55,
      ease: EASE,
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    first.current = false;
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const pct = (value / max) * 100;

  return (
    <div className="w-full">
      <div style={{ "--fill": `${pct}%` } as CSSProperties}>
        <input
          type="range"
          min={0}
          max={max}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="prob-slider w-full"
          aria-label={ariaLabel}
        />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[9px] tracking-[0.22em] text-white/50">
        <span>0%</span>
        <span className={tone === "gold" ? "text-gold-soft/70" : "text-violet-neon/70"}>
          YOUR CALL
        </span>
        <span>{max}%</span>
      </div>
      <span className="sr-only" aria-live="polite">
        {display} percent
      </span>
    </div>
  );
}
