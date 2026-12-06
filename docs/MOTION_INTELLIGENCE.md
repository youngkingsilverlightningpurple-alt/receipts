# Motion Intelligence

`lib/motion-intel/` — not an animation library. An intelligence layer
that decides **when, why, how, and how much** the interface moves.

## Rule One

> Movement emerges from STATE, never timers.

Nothing in this system moves randomly and nothing moves because
milliseconds elapsed. Every animation communicates: a deadline
approaching, a market intensifying, a verdict settling, a receipt
being honored, a hand pointing at something. When the state is quiet,
the room is quiet.

## The six awareness channels

The engine observes six inputs and synthesizes them into one emotional
language:

| Channel | Source | What it changes |
|---|---|---|
| **State** | `market.status` | emotion mapping (curiosity → focus → tension → solemnize → pride) |
| **Context** | route pathname | per-page emotional base (`emotionForPath`) |
| **Emotion** | synthesized | breath period/depth, motion scale, glow, warmth, particle mode |
| **Attention** | pointer + scroll velocity | spotlight position, focus glow, canvas drift |
| **Performance** | measured FPS EMA | auto-degrade below 45 fps (`perfScale` → 0.55) |
| **User** | `prefers-reduced-motion`, battery | stillness mode; battery scale 0.6 below 25% |

Two observed *quantities* worth noting because they are honest:

- **Urgency** — the nearest live deadline on the floor, normalized
  (≤30 min ⇒ 1, ≥12 h ⇒ 0). Computed from the world's `endsAt` fields
  when state changes; a pure observation, never a poll.
- **Network activity** — recency-weighted pulse over the last 120 s of
  social events plus live-market count.

## The pipeline

```mermaid
flowchart LR
    subgraph OBS["Observed inputs"]
        MS["market.status"]
        PATH["route"]
        SOC["social activity<br/>+ deadlines"]
        ENV["reduced-motion<br/>battery · visibility"]
        PTR["pointer · scroll"]
    end

    OBS --> EM["emotion + atmosphere"]
    EM --> LANG["MotionLanguage<br/>breath period/depth · motion scale<br/>particle density · glow · warmth"]
    LANG --> DISC["Discrete snapshot<br/>React consumers (useSyncExternalStore)"]
    LANG --> CONT["Continuous channel<br/>mutable ref — zero re-renders"]
    CONT --> LOOP["THE ONE rAF LOOP"]
    PTR --> LOOP
    LOOP --> CSSV["CSS custom properties<br/>epsilon-gated writes"]
    LOOP --> CANVAS["Canvas intelligence<br/>particles · breath · spotlight"]
```

- **Discrete channel** — emotion/atmosphere changes are rare; React
  consumers re-render only when the *identity* of the snapshot
  changes (`useSyncExternalStore` with an equality gate, FPS binned
  to deciles so the meter does not thrash).
- **Continuous channel** — breath phase, attention, fps, perfScale
  flow through a mutable ref that canvas systems read per frame. No
  re-renders, ever, for continuous quantities.
- **One loop** — a single rAF drives breath, attention smoothing, FPS
  measurement and CSS variable writes. There is no second timer.

## Intent — components ask for behavior, not frames

`useIntent()` returns `intent(kind, { urgency })` → an `IntentSpec`
(duration, stagger, distance, blur) resolved from the *current*
emotion language. Kinds include `enter`, `converge`, `solemnize`,
`scatter`. Components never hardcode `0.3s`; they ask "how does this
room want an entrance right now?" — and the pacing follows the state:

- the **resolution chamber hush** stretches `solemnize` because the
  emotion is `solemnize` with a damped language;
- the **evidence anchoring choreography** in `EvidenceBoard` derives
  its stage cadence from `intent("converge")` — an intense room hashes
  visibly faster, a calm room slower;
- **`useReceiptAssembly()`** assembles the receipt section by section
  at the *pride* pace of the current language — the artifact earns its
  reveal.

## Atmospheres

An atmosphere is a lighting state, not a theme switch. The engine
writes `data-atmo` on `<html>`; the CSS bridge eases numeric
variables — nothing jumps.

```mermaid
stateDiagram-v2
    [*] --> calm
    calm --> curious: landing / browsing
    curious --> focused: user reads an argument
    focused --> intense: market LIVE · urgency rises
    intense --> solemn: RESOLVING — the room goes quiet<br/>breath +2.4s · depth ×0.45 · motion ×0.55
    solemn --> resolved: verdict lands
    resolved --> pride: RECEIPT_GENERATED — warm gold undertone
    pride --> calm: user leaves the artifact
    historical: wall / archived artifacts
    calm --> historical: visiting the wall
```

While resolving, the language shift is explicit in code: breath
period +2.4 s, depth ×0.45, motion ×0.55, particle density ×0.5,
link brightness ×0.6, warmth 0.45 — the room literally holds its
breath while truth is decided.

## The CSS bridge (one writer)

The engine is the **single writer** of the presentation variables:

| Variable | Meaning | Written when changed by ≥ ε |
|---|---|---|
| `--breath-ms` | global breath period | 1 ms gate, ~30 fps cadence |
| `--atmo-glow` | atmosphere glow strength | 0.003 |
| `--atmo-warm` | warmth of the light | 0.003 |
| `--fog-depth` | depth of the fog layer | 0.003 |
| `--attn-focus` | how locked-in the user's gaze is | 0.003 (0 in stillness) |
| `--attn-x / --attn-y` | spotlight position | 0.05 — compositor-only, consumed via transform |

Consumers (`globals.css` + `BreathRoot` + the canvas) only *read*.
Breath depth, motion scale and link brightness are **not** written as
CSS — the canvas reads them through the continuous ref, so writing
them would be dead weight every frame.

## Performance contract

- ONE rAF loop for the whole system. No timers drive motion.
- CSS var writes epsilon-gated and throttled to ~30 fps.
- `document.hidden` → the loop early-returns after fps accounting;
  the canvas sleeps.
- FPS EMA drives auto-degrade: below 45 fps for >2 s eases
  `perfScale` toward 0.55; above 55 fps it recovers.
- Battery API (where supported): below 25% and discharging ⇒ global
  motion scale 0.6.
- `MotionConfig reducedMotion="user"` wraps the whole tree: every
  framer-motion animation defers to the OS setting; the CSS
  kill-switch handles the stylesheet half. One switch, whole room.
- Stillness is not deadness: with reduced motion the room keeps a
  calm constant glow (`--attn-focus: 0`, pulses frozen at rest
  opacity) instead of a frozen mid-pulse.

## Memory — the interface remembers

`useMotionMemory(key)` (sessionStorage, `receipts.motion.memory.v1`)
lets an element that was already seen *continue* instead of performing
its entrance again. The room never resets its manners on navigation.

## Debugging

`?motion=1` or the localStorage flag opens `MotionDebugPanel`
(dev-only): live emotion, atmosphere, FPS, urgency, attention — and
emotion overrides. Production never shows it.
