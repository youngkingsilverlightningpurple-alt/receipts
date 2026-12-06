"use client";

/* ── Receipts · THE MOTION INTELLIGENCE ENGINE ────────────────────────
   Phase 5 · Operation Polish · THE LIVING INTELLIGENCE SPRINT

   Not an animation library. An intelligence layer that decides WHEN,
   WHY, HOW, and HOW MUCH the interface should move.

   • Movement emerges from STATE, never timers.
   • Rule One: nothing moves randomly — every animation communicates.
   • The engine OBSERVES Truth Engine + Social Layer. It never mutates
     app state. The constitution's layering is untouched.

   Architecture:
     UI components → useIntent() / useMotionIntel() → this engine
     this engine → CSS custom properties (one writer, GPU-cheap)
     this engine → continuous ref (canvas particle intelligence)
     this engine ← market status, social activity, deadlines (observed)

   Performance contract:
   • ONE rAF loop for the whole system (breath, attention, FPS).
   • CSS vars written only when values actually change (epsilon gate).
   • React re-renders only on DISCRETE state changes (emotion/atmosphere).
   • Pauses when the tab is hidden; respects prefers-reduced-motion;
     degrades gracefully below 45fps; battery-aware on supported devices. */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { useMarket } from "@/lib/engine/store";
import { useSocial } from "@/lib/social/store";
import {
  atmosphereFor,
  EMOTION_LANGUAGE,
  emotionForPath,
  intent as resolveIntent,
} from "./presets";
import type {
  AttentionState,
  Atmosphere,
  Emotion,
  IntelSnapshot,
  IntentKind,
  IntentSpec,
  MotionLanguage,
} from "./types";

/* ── Continuous channel — read by the canvas, never re-renders ──────── */

export interface ContinuousIntel {
  breathPhase: number; //      0..1 — the global breathing cycle
  breathPeriod: number; //     seconds
  breathDepth: number; //      0..1
  attention: AttentionState;
  motionScale: number;
  particleDensity: number;
  linkBrightness: number;
  glowStrength: number;
  fogDepth: number;
  warmth: number;
  particleMode: string;
  fps: number;
  perfScale: number; //       auto-degrade 1 → 0.55
  batteryScale: number; //    1, or 0.6 when battery is low
  hidden: boolean;
  reduced: boolean;
}

/* ── Memory — the interface remembers where you have been ───────────── */

const MEMORY_KEY = "receipts.motion.memory.v1";

function memoryLoad(): Record<string, number> {
  try {
    return JSON.parse(window.sessionStorage.getItem(MEMORY_KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

function memorySave(m: Record<string, number>) {
  try {
    window.sessionStorage.setItem(MEMORY_KEY, JSON.stringify(m));
  } catch {
    /* private mode — the interface simply forgets gracefully */
  }
}

/* ── Context ────────────────────────────────────────────────────────── */

interface MotionIntelValue {
  snap: IntelSnapshot;
  /** intent() — ask for behavior, receive the exact motion spec. */
  intent: (kind: IntentKind, opts?: { urgency?: number }) => IntentSpec;
  /** Continuous channel ref — for canvas systems (no re-renders). */
  continuous: React.RefObject<ContinuousIntel>;
  /** Debug override (dev-only panel). null = follow the app. */
  override: Emotion | null;
  setOverride: (e: Emotion | null) => void;
}

const MotionIntelContext = createContext<MotionIntelValue | null>(null);

const EPS = {
  css: 0.003,
  fps: 0.5,
};

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { market, demo } = useMarket();
  const { activity, world, hydrated: socialHydrated, now } = useSocial();

  /* ── Debug override (dev-only; production stays on auto) ── */
  const [override, setOverride] = useState<Emotion | null>(null);

  /* ── Environment flags ── */
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  const batteryRef = useRef(1);

  /* ── Continuous channel (mutable ref; zero re-renders) ── */
  const continuous = useRef<ContinuousIntel>({
    breathPhase: 0,
    breathPeriod: 6.4,
    breathDepth: 0.5,
    attention: { x: 0.5, y: 0.42, focus: 0, scrollEnergy: 0 },
    motionScale: 1,
    particleDensity: 1,
    linkBrightness: 1,
    glowStrength: 1,
    fogDepth: 1,
    warmth: 0.12,
    particleMode: "drift",
    fps: 60,
    perfScale: 1,
    batteryScale: 1,
    hidden: false,
    reduced: false,
  });

  /* Attention targets — raw input, smoothed each frame. */
  const attnTarget = useRef({ x: 0.5, y: 0.42 });
  const scrollTarget = useRef(0);
  const lastScrollY = useRef(0);
  const lastScrollT = useRef(0);

  /* Low-fps watchdog */
  const lowSince = useRef<number | null>(null);

  /* ── Derived OBSERVED state (runs when app state changes) ── */

  const emotion: Emotion = override ?? emotionForPath(pathname, market?.status ?? null);

  /* Urgency — the nearest live deadline on the floor, normalized
     (≤30min ⇒ 1, ≥12h ⇒ 0). A pure observation; never a timer. */
  const urgency = useMemo(() => {
    if (!socialHydrated || !world) return 0;
    const nowMs = now;
    let nearest = Infinity;
    for (const m of world.markets) {
      if (m.status === "LIVE" || m.status === "NEGOTIATING") {
        const left = m.endsAt - nowMs;
        if (left > 0 && left < nearest) nearest = left;
      }
    }
    if (!Number.isFinite(nearest)) return 0;
    const minutes = nearest / 60000;
    return clamp01(1 - (minutes - 30) / (12 * 60 - 30));
  }, [socialHydrated, world, now]);

  /* Network activity — how alive the floor is right now:
     recent events (120s window, recency-weighted) + live markets. */
  const networkActivity = useMemo(() => {
    if (!socialHydrated || !world) return 0.18;
    const nowMs = now;
    let pulse = 0;
    for (const e of activity) {
      const age = nowMs - e.at;
      if (age < 120000) pulse += 1 - age / 120000;
    }
    const liveCount = world.markets.filter((m) => m.status === "LIVE").length;
    return clamp01((pulse * 0.09 + liveCount * 0.05) * 1.4);
  }, [socialHydrated, world, activity, now]);

  const atmosphere: Atmosphere = atmosphereFor(emotion, market?.status ?? null, urgency);

  /* Resolution stage awareness — the engine knows the ceremony:
     resolving hush → receipt pride. Observed, never polled. */
  const stageEmotionBoost = market?.status === "RESOLVING" ? 1 : 0;
  const resolvedNow = market?.status === "RESOLVED" || market?.status === "RECEIPT_GENERATED";

  const lang = useMemo<MotionLanguage>(() => {
    const base = EMOTION_LANGUAGE[emotion];
    if (stageEmotionBoost) {
      /* The room goes quiet while truth is being decided. */
      return {
        ...base,
        breathPeriod: base.breathPeriod + 2.4,
        breathDepth: base.breathDepth * 0.45,
        motionScale: base.motionScale * 0.55,
        particleDensity: base.particleDensity * 0.5,
        linkBrightness: base.linkBrightness * 0.6,
        warmth: 0.45,
      };
    }
    if (emotion === "curiosity" && resolvedNow) {
      /* A resolved verdict on the landing floor — warm undertone. */
      return { ...base, warmth: 0.5, glowStrength: base.glowStrength * 1.15 };
    }
    return base;
  }, [emotion, stageEmotionBoost, resolvedNow]);

  /* ── Discrete snapshot for React consumers ── */
  const snapRef = useRef<IntelSnapshot | null>(null);
  const listenersRef = useRef(new Set<() => void>());

  const publish = useCallback(() => {
    const prev = snapRef.current;
    const next: IntelSnapshot = {
      emotion,
      atmosphere,
      language: lang,
      attention: continuous.current.attention,
      networkActivity,
      urgency,
      fps: continuous.current.fps,
      reducedMotion: reduced,
      hidden,
    };
    const same =
      prev &&
      prev.emotion === next.emotion &&
      prev.atmosphere === next.atmosphere &&
      prev.language === next.language &&
      prev.networkActivity === next.networkActivity &&
      prev.urgency === next.urgency &&
      prev.reducedMotion === next.reducedMotion &&
      prev.hidden === next.hidden &&
      Math.round(prev.fps / 10) === Math.round(next.fps / 10);
    if (same) return;
    snapRef.current = next;
    listenersRef.current.forEach((l) => l());
  }, [emotion, atmosphere, lang, networkActivity, urgency, reduced, hidden]);

  const subscribeSnap = useCallback((l: () => void) => {
    listenersRef.current.add(l);
    return () => listenersRef.current.delete(l);
  }, []);

  const getSnap = useCallback(() => {
    if (!snapRef.current) publish();
    return snapRef.current as IntelSnapshot;
  }, [publish]);

  useSyncExternalStore(subscribeSnap, getSnap, getSnap);

  /* Publish whenever observed state changes. */
  useEffect(() => {
    publish();
  }, [publish]);

  /* Keep continuous channel in sync with discrete language. */
  useEffect(() => {
    const c = continuous.current;
    c.breathPeriod = lang.breathPeriod;
    c.breathDepth = lang.breathDepth;
    c.motionScale = lang.motionScale;
    c.particleDensity = lang.particleDensity;
    c.linkBrightness = lang.linkBrightness;
    c.glowStrength = lang.glowStrength;
    c.fogDepth = lang.fogDepth;
    c.warmth = lang.warmth;
    c.particleMode = lang.particleMode;
    c.reduced = reduced;
    c.hidden = hidden;
  }, [lang, reduced, hidden]);

  /* ── Environment listeners ── */
  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onRm = () => setReduced(rm.matches);
    onRm();
    rm.addEventListener?.("change", onRm);

    const onVis = () => {
      setHidden(document.hidden);
      continuous.current.hidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVis);

    /* Battery awareness — the floor stays alive, just quieter. */
    type BatteryLike = { level: number; charging: boolean };
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> };
    let batteryInterval: ReturnType<typeof setInterval> | null = null;
    nav.getBattery?.().then((b) => {
      const read = () => {
        batteryRef.current = !b.charging && b.level < 0.25 ? 0.6 : 1;
        continuous.current.batteryScale = batteryRef.current;
      };
      read();
      batteryInterval = setInterval(read, 30000);
    }).catch(() => {});

    return () => {
      rm.removeEventListener?.("change", onRm);
      document.removeEventListener("visibilitychange", onVis);
      if (batteryInterval) clearInterval(batteryInterval);
    };
  }, []);

  /* ── Input listeners — attention is earned, not assumed ── */
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      attnTarget.current.x = e.clientX / window.innerWidth;
      attnTarget.current.y = e.clientY / window.innerHeight;
    };
    const onScroll = () => {
      const t = performance.now();
      const dy = Math.abs(window.scrollY - lastScrollY.current);
      const dt = Math.max(16, t - lastScrollT.current);
      const v = dy / dt; // px per ms
      scrollTarget.current = clamp01(scrollTarget.current * 0.6 + (v / 2.2) * 0.6);
      lastScrollY.current = window.scrollY;
      lastScrollT.current = t;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  /* ── THE ONE LOOP — breath, attention, FPS, CSS vars ── */
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let fpsEma = 60;
    let focus = 0;
    let lastWrite = 0;

    /* cached var values — write only what changed */
    const written: Record<string, string> = {};

    const setVar = (root: HTMLElement, name: string, value: string, eps: number) => {
      const prev = written[name];
      if (prev) {
        const pv = parseFloat(prev);
        if (Number.isFinite(pv)) {
          const nv = parseFloat(value);
          if (Number.isFinite(nv) && Math.abs(nv - pv) < eps) return;
        } else if (prev === value) return;
      }
      root.style.setProperty(name, value);
      written[name] = value;
    };

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      const c = continuous.current;

      /* FPS — honest measurement */
      const inst = 1 / Math.max(dt, 1 / 240);
      fpsEma += (inst - fpsEma) * 0.05;
      c.fps = fpsEma;

      if (document.hidden) return; // the room sleeps when unseen

      /* Auto-degrade — below 45fps the world quietly simplifies. */
      if (fpsEma < 45) {
        if (lowSince.current === null) lowSince.current = t;
        if (t - lowSince.current > 2000) c.perfScale += (0.55 - c.perfScale) * 0.02;
      } else if (fpsEma > 55) {
        lowSince.current = null;
        c.perfScale += (1 - c.perfScale) * 0.01;
      }

      /* Breath — the resting pulse of every surface. */
      c.breathPhase = (c.breathPhase + dt / c.breathPeriod) % 1;

      /* Attention — smoothed; focus rises with stillness of the hand. */
      const a = c.attention;
      a.x += (attnTarget.current.x - a.x) * 0.06;
      a.y += (attnTarget.current.y - a.y) * 0.06;
      scrollTarget.current *= 0.92;
      a.scrollEnergy += (scrollTarget.current - a.scrollEnergy) * 0.1;
      const pointerIdle = Math.min(1, Math.hypot(attnTarget.current.x - a.x, attnTarget.current.y - a.y) * 40);
      focus += ((1 - pointerIdle) * (1 - a.scrollEnergy * 0.7) - focus) * 0.04;
      a.focus = clamp01(focus);

      /* CSS variables — one writer, epsilon-gated. Only variables with
         real consumers are written: the canvas reads breath depth,
         motion scale and link brightness through the continuous ref,
         so writing them as CSS would be dead weight every frame. */
      const root = document.documentElement;
      const nowMs = performance.now();
      /* atmosphere identity — always honest, even in stillness */
      const atmoAttr = root.getAttribute("data-atmo");
      if (atmoAttr !== atmosphere) root.setAttribute("data-atmo", atmosphere);
      const emoAttr = root.getAttribute("data-emotion");
      if (emoAttr !== emotion) root.setAttribute("data-emotion", emotion);
      if (nowMs - lastWrite > 33 && !c.reduced) {
        lastWrite = nowMs;
        setVar(root, "--breath-ms", Math.round(c.breathPeriod * 1000) + "ms", 1);
        setVar(root, "--atmo-glow", c.glowStrength.toFixed(3), EPS.css);
        setVar(root, "--atmo-warm", c.warmth.toFixed(3), EPS.css);
        setVar(root, "--fog-depth", c.fogDepth.toFixed(3), EPS.css);
        setVar(root, "--attn-focus", (a.focus * 0.6).toFixed(3), EPS.css);
        /* the eye, for the spotlight that follows it — compositor-only
           (BreathRoot consumes these through transform, never paint) */
        setVar(root, "--attn-x", (a.x * 100).toFixed(2) + "vw", 0.05);
        setVar(root, "--attn-y", (a.y * 100).toFixed(2) + "vh", 0.05);
      }
      if (c.reduced) {
        /* stillness: single calm write, no spotlight follow */
        setVar(root, "--attn-focus", "0", 1);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [atmosphere, emotion]);

  /* ── intent() — stable across renders ── */
  const intentFn = useCallback(
    (kind: IntentKind, opts?: { urgency?: number }) =>
      resolveIntent(kind, lang, { urgency: opts?.urgency ?? urgency, reduced }),
    [lang, urgency, reduced]
  );

  const value = useMemo<MotionIntelValue>(
    () => ({
      snap: getSnap(),
      intent: intentFn,
      continuous,
      override,
      setOverride,
    }),
    [getSnap, intentFn, override]
  );

  /* reducedMotion="user" — every framer animation in the tree defers to
     prefers-reduced-motion. The CSS kill-switch handles stylesheets; this
     handles the JS half. One switch, whole room. */
  return (
    <MotionIntelContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </MotionIntelContext.Provider>
  );
}

export function useMotionIntel(): MotionIntelValue {
  const ctx = useContext(MotionIntelContext);
  if (!ctx) throw new Error("useMotionIntel must be used inside MotionProvider");
  return ctx;
}

/* ── useIntent — components ask for behavior, not frames ────────────── */

export function useIntent() {
  const { intent } = useMotionIntel();
  return intent;
}

/* ── useMotionMemory — the interface remembers ────────────────────────
   Elements that were already seen do not perform their entrance again;
   they simply continue, as if the room never reset.                    */

export function useMotionMemory(key: string): [boolean, () => void] {
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => {
    const m = memoryLoad();
    setSeen(Boolean(m[key]));
  }, [key]);
  const mark = useCallback(() => {
    setSeen((s) => {
      if (s) return s;
      const m = memoryLoad();
      m[key] = Date.now();
      memorySave(m);
      return true;
    });
  }, [key]);
  return [seen === true, mark];
}

/* ── useReceiptAssembly — "I watched truth become permanent" ──────────
   The receipt never simply appears. It ASSEMBLES: proof, evidence,
   verdict, hash, signatures, timeline — one by one, each section
   acknowledging the previous. Pacing emerges from the emotional
   language (pride pace), never from arbitrary timers.                  */

export function useReceiptAssembly(stageCount: number, opts?: { skip?: boolean }) {
  const { snap, intent } = useMotionIntel();
  const spec = intent("solemnize");
  const stageMs = Math.max(220, spec.stagger * 1000 * 2.6);
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    if (opts?.skip || snap.reducedMotion) {
      setVisible(stageCount);
      return;
    }
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      n += 1;
      setVisible(n);
      if (n < stageCount) timer = setTimeout(step, stageMs);
    };
    timer = setTimeout(step, stageMs * 0.4);
    return () => clearTimeout(timer);
    /* pace derives from the current emotional language */
  }, [stageCount, stageMs, opts?.skip, snap.reducedMotion]);

  const done = visible >= stageCount;
  return { visible, done, stageMs, spec };
}
