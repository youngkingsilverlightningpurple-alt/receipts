/* ── Receipts · Motion Intelligence Engine · types ────────────────────
   Phase 5 · Operation Polish · THE LIVING INTELLIGENCE SPRINT

   This is not an animation library. It is the layer that decides
   WHEN, WHY, HOW, and HOW MUCH the interface should move.

   Rule One: nothing moves randomly. Every animation communicates
   information. Movement emerges from state, never timers.

   Layering (constitution preserved):
     UI  →  Motion Intelligence (observes; never mutates app state)
         →  Truth Engine  →  Market Adapter  →  Blockchain
         →  Social Layer

   The engine is a pure observer of Truth Engine + Social Layer state.
   Components read motion INTENT from here; they never animate on their
   own timers for state-driven behavior.                               */

export type Emotion =
  | "curiosity" //      Landing — invite the eye, seed wonder
  | "tension" //        Negotiation — two sides, gravity between them
  | "resolve" //        Commitment — the vault, weight and certainty
  | "investigation" //  Evidence — examination, careful and close
  | "relief" //         Resolution — exhale, the truth is out
  | "pride" //          Receipt — an artifact worth keeping
  | "legacy" //         Wall — the museum, memory preserved
  | "identity" //       Profile — this is who you are here
  | "exploration" //    Discover — roam, compare, wander
  | "energy"; //        Market — living odds, heartbeat of the floor

export type Atmosphere =
  | "calm" //      resting — sparse particles, slow breath
  | "focused" //   one thing matters — narrowed light, quiet edges
  | "active" //    the floor is alive — energy rising
  | "intense" //   negotiation heat — coordinated particles
  | "resolved" //  verdict reached — stillness, warm gold
  | "historical"; // museum light — drifting upward, preserved

/** Particle behavior — emerges from state, never timers. */
export type ParticleMode =
  | "drift" //     ambient default — slow, upward, independent
  | "orbit" //     negotiation — particles orbit both sides
  | "converge" //  agreement — particles pull toward the meet point
  | "calm" //      resolution — motion becomes nearly still
  | "crystallize" // receipt — particles lock into place
  | "ascend"; //   wall — slow upward drift, like preserved memories

export interface MotionLanguage {
  /** Breath cycle in seconds — the resting pulse of every surface. */
  breathPeriod: number;
  /** Breath depth 0..1 — how visibly surfaces breathe. */
  breathDepth: number;
  /** Global motion multiplier — 0.6 calm … 1.25 intense. */
  motionScale: number;
  /** Ambient particle density multiplier. */
  particleDensity: number;
  /** Particle behavior mode. */
  particleMode: ParticleMode;
  /** Constellation link brightness multiplier. */
  linkBrightness: number;
  /** Ambient glow strength multiplier. */
  glowStrength: number;
  /** Fog/haze opacity multiplier (depth of the room). */
  fogDepth: number;
  /** Warm shift 0 (violet night) … 1 (gold museum light). */
  warmth: number;
  /** Stagger between siblings in orchestration reveals (s). */
  stagger: number;
  /** Base duration multiplier for orchestrated entrances. */
  pace: number;
}

export interface AttentionState {
  /** Normalized pointer position 0..1 (smoothed). */
  x: number;
  y: number;
  /** 0..1 — how strongly the interface believes the eye is engaged. */
  focus: number;
  /** Smoothed scroll velocity, normalized. */
  scrollEnergy: number;
}

export interface IntelSnapshot {
  emotion: Emotion;
  atmosphere: Atmosphere;
  language: MotionLanguage;
  attention: AttentionState;
  /** 0..1 — how alive the social floor currently is. */
  networkActivity: number;
  /** 0..1 — urgency of the nearest deadline, if any. */
  urgency: number;
  /** Measured frame rate (smoothed). */
  fps: number;
  /** True when the user prefers stillness. */
  reducedMotion: boolean;
  /** True when the tab is hidden — all loops paused. */
  hidden: boolean;
}

/** The intent() vocabulary — components ask for behavior, not frames. */
export type IntentKind =
  | "attend" //     gently pull the eye to something that matters
  | "acknowledge" // confirm an interaction — small, confident response
  | "weigh" //      something heavy is being decided (vault, lock)
  | "reveal" //     orchestrated entrance, one truth at a time
  | "converge" //   two sides agreeing — gravity toward the meet point
  | "celebrate" //  a win — warm, earned, brief
  | "solemnize" //  permanence — the receipt becomes immutable
  | "release"; //   resolution relief — everything exhales

export interface IntentSpec {
  duration: number;
  ease: readonly number[];
  /** Suggested transform for the intent, pre-scaled by motion language. */
  delta: { x?: number; y?: number; scale?: number };
  /** Whether this intent should pulse glow (and how much). */
  glow: number;
  /** Stagger for lists orchestrating under this intent (s). */
  stagger: number;
}
