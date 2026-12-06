/* ── Motion Intelligence · emotional presets ──────────────────────────
   Every screen has an emotional identity. Movement emerges from it.

   Emotional map:
     Landing      Curiosity
     Negotiation  Tension
     Commitment   Resolve
     Evidence     Investigation
     Resolution   Relief
     Receipt      Pride
     Wall         Legacy
     Profile      Identity
     Discover     Exploration
     Market       Energy

   These presets are the interface's resting personality. The engine
   modulates them with attention, urgency, and network activity —
   but the base tone always comes from here.                           */

import type { Atmosphere, Emotion, IntentKind, IntentSpec, MotionLanguage } from "./types";

/** The confident expo-out curve — the house curve of Receipts. */
export const HOUSE_EASE = [0.22, 1, 0.36, 1] as const;
/** Slow arrival — for things that should feel inevitable. */
export const SOLEMN_EASE = [0.65, 0, 0.35, 1] as const;
/** Gentle settle — for exhales and releases. */
export const SETTLE_EASE = [0.33, 0, 0.15, 1] as const;

export const EMOTION_LANGUAGE: Record<Emotion, MotionLanguage> = {
  /* Landing — curiosity: inviting, softly alive, nothing demands. */
  curiosity: {
    breathPeriod: 6.4,
    breathDepth: 0.5,
    motionScale: 0.95,
    particleDensity: 1.0,
    particleMode: "drift",
    linkBrightness: 1.0,
    glowStrength: 1.0,
    fogDepth: 1.0,
    warmth: 0.12,
    stagger: 0.09,
    pace: 1.0,
  },
  /* Negotiation — tension: the room narrows, particles take sides. */
  tension: {
    breathPeriod: 4.6,
    breathDepth: 0.85,
    motionScale: 1.15,
    particleDensity: 1.25,
    particleMode: "orbit",
    linkBrightness: 1.3,
    glowStrength: 1.25,
    fogDepth: 0.8,
    warmth: 0.05,
    stagger: 0.06,
    pace: 0.85,
  },
  /* Commitment — resolve: weight. Everything slows, nothing floats. */
  resolve: {
    breathPeriod: 7.2,
    breathDepth: 0.35,
    motionScale: 0.8,
    particleDensity: 0.8,
    particleMode: "converge",
    linkBrightness: 1.1,
    glowStrength: 1.1,
    fogDepth: 0.9,
    warmth: 0.2,
    stagger: 0.12,
    pace: 1.15,
  },
  /* Evidence — investigation: close, careful, quiet edges. */
  investigation: {
    breathPeriod: 6.8,
    breathDepth: 0.4,
    motionScale: 0.85,
    particleDensity: 0.7,
    particleMode: "drift",
    linkBrightness: 0.8,
    glowStrength: 0.9,
    fogDepth: 0.7,
    warmth: 0.08,
    stagger: 0.07,
    pace: 1.05,
  },
  /* Resolution — relief: the exhale. Noise disappears, gold warms. */
  relief: {
    breathPeriod: 8.0,
    breathDepth: 0.3,
    motionScale: 0.7,
    particleDensity: 0.6,
    particleMode: "calm",
    linkBrightness: 0.9,
    glowStrength: 1.15,
    fogDepth: 1.1,
    warmth: 0.62,
    stagger: 0.14,
    pace: 1.2,
  },
  /* Receipt — pride: an artifact assembling itself. Deliberate. */
  pride: {
    breathPeriod: 7.6,
    breathDepth: 0.32,
    motionScale: 0.75,
    particleDensity: 0.9,
    particleMode: "crystallize",
    linkBrightness: 0.85,
    glowStrength: 1.3,
    fogDepth: 1.15,
    warmth: 0.7,
    stagger: 0.16,
    pace: 1.25,
  },
  /* Wall — legacy: museum light. Memories drift upward, preserved. */
  legacy: {
    breathPeriod: 9.0,
    breathDepth: 0.28,
    motionScale: 0.65,
    particleDensity: 1.1,
    particleMode: "ascend",
    linkBrightness: 0.75,
    glowStrength: 0.95,
    fogDepth: 1.2,
    warmth: 0.55,
    stagger: 0.11,
    pace: 1.1,
  },
  /* Profile — identity: steady, grounded, personal. */
  identity: {
    breathPeriod: 7.0,
    breathDepth: 0.45,
    motionScale: 0.9,
    particleDensity: 0.85,
    particleMode: "drift",
    linkBrightness: 0.95,
    glowStrength: 1.0,
    fogDepth: 1.0,
    warmth: 0.25,
    stagger: 0.08,
    pace: 1.0,
  },
  /* Discover — exploration: wide, roaming, quietly eager. */
  exploration: {
    breathPeriod: 6.0,
    breathDepth: 0.55,
    motionScale: 1.0,
    particleDensity: 1.15,
    particleMode: "drift",
    linkBrightness: 1.05,
    glowStrength: 1.0,
    fogDepth: 0.95,
    warmth: 0.15,
    stagger: 0.07,
    pace: 0.95,
  },
  /* Market — energy: the heartbeat of the floor. */
  energy: {
    breathPeriod: 5.2,
    breathDepth: 0.7,
    motionScale: 1.1,
    particleDensity: 1.3,
    particleMode: "drift",
    linkBrightness: 1.25,
    glowStrength: 1.15,
    fogDepth: 0.85,
    warmth: 0.1,
    stagger: 0.07,
    pace: 0.9,
  },
};

/** Route → emotional identity. The room knows where the ceremony is:
 *  tension while offers fly, resolve once the vault holds the stakes,
 *  relief the moment truth settles. Status comes from the Truth
 *  Engine — observed, never polled. */
export function emotionForPath(path: string, marketStatus?: string | null): Emotion {
  const settled = marketStatus === "RESOLVED" || marketStatus === "RECEIPT_GENERATED";
  const committed = marketStatus === "LOCKED" || marketStatus === "LIVE" || settled;
  if (path.startsWith("/negotiate")) return committed ? "resolve" : "tension";
  if (path.startsWith("/create")) return marketStatus === "DRAFT" || !marketStatus ? "curiosity" : "resolve";
  if (path.startsWith("/resolve")) return settled ? "relief" : "investigation";
  if (path.startsWith("/receipt")) return "pride";
  if (path.startsWith("/wall")) return "legacy";
  if (path.startsWith("/profile")) return "identity";
  if (path.startsWith("/discover")) return "exploration";
  if (path.startsWith("/market")) return "energy";
  return "curiosity";
}

/** Emotion + market state → atmosphere weather. */
export function atmosphereFor(emotion: Emotion, marketStatus?: string | null, urgency = 0): Atmosphere {
  switch (emotion) {
    case "tension":
      return urgency > 0.55 ? "intense" : "focused";
    case "resolve":
      return "focused";
    case "investigation":
      return "focused";
    case "relief":
      return "resolved";
    case "pride":
      return "resolved";
    case "legacy":
      return "historical";
    case "energy":
      return urgency > 0.7 ? "intense" : "active";
    case "exploration":
      return "active";
    case "identity":
      return "calm";
    case "curiosity":
    default:
      return marketStatus && marketStatus !== "DRAFT" ? "active" : "calm";
  }
}

/* ── intent() — the vocabulary of behavior ────────────────────────────
   Components never call animate() for state-driven motion. They ask
   for an INTENT, and the engine answers with the exact motion spec
   the current emotional state implies. Same intent, different rooms,
   different movement — the interface speaks in context.               */

const INTENT_BASE: Record<IntentKind, Omit<IntentSpec, "duration" | "stagger"> & { baseDuration: number }> = {
  attend: { ease: HOUSE_EASE, delta: { y: -2, scale: 1.008 }, glow: 0.5, baseDuration: 0.9 },
  acknowledge: { ease: HOUSE_EASE, delta: { scale: 0.985 }, glow: 0.25, baseDuration: 0.45 },
  weigh: { ease: SOLEMN_EASE, delta: { scale: 0.992, y: 1 }, glow: 0.8, baseDuration: 1.4 },
  reveal: { ease: HOUSE_EASE, delta: { y: 18 }, glow: 0.15, baseDuration: 1.0 },
  converge: { ease: SOLEMN_EASE, delta: { scale: 1.01 }, glow: 0.7, baseDuration: 1.6 },
  celebrate: { ease: HOUSE_EASE, delta: { scale: 1.02, y: -3 }, glow: 1.0, baseDuration: 1.2 },
  solemnize: { ease: SOLEMN_EASE, delta: { scale: 1.0, y: -1 }, glow: 1.0, baseDuration: 2.2 },
  release: { ease: SETTLE_EASE, delta: { y: -4 }, glow: 0.4, baseDuration: 1.8 },
};

/**
 * intent(kind) → the motion spec this moment deserves.
 * `pace` from the emotional language stretches or compresses time;
 * `motionScale` shapes how far things travel; urgency sharpens glow.
 */
export function intent(
  kind: IntentKind,
  lang: MotionLanguage,
  opts?: { urgency?: number; reduced?: boolean }
): IntentSpec {
  const base = INTENT_BASE[kind];
  const urgency = opts?.urgency ?? 0;
  const reduced = opts?.reduced ?? false;
  const scale = reduced ? 0.4 : lang.motionScale;
  return {
    duration: base.baseDuration * lang.pace * (reduced ? 0.5 : 1),
    ease: base.ease,
    delta: {
      x: (base.delta.x ?? 0) * scale,
      y: (base.delta.y ?? 0) * scale,
      scale: 1 + ((base.delta.scale ?? 1) - 1) * scale,
    },
    glow: base.glow * lang.glowStrength * (1 + urgency * 0.35) * (reduced ? 0.3 : 1),
    stagger: lang.stagger * (reduced ? 0.4 : 1),
  };
}
