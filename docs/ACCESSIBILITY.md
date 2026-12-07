# Accessibility

Receipts targets WCAG 2.1 AA on an OLED-dark design system, with
stated higher bars where the product carries truth (contrast on
settled verdicts, focus visibility, keyboard-complete flows). This
document lists what is implemented, where, and how to verify it.

## Keyboard — the product is fully operable without a mouse

- **Skip link**: first tab stop, visible on focus, jumps to
  `main#main` (`.skip-link` in `globals.css`, `layout.tsx`).
- **Tab path audited**: first 14 stops on the landing page are
  logo → nav → chain pills → CTA → content; no traps, no duplicates.
  Decorative motion wrappers carry explicit `tabIndex={-1}` so
  framer-motion cannot inject double stops (gold-master fix #3).
- **Escape** closes every sheet, popover and dialog.
- **The arena slider** is a native `input[type=range]` (free
  arrow/Home/End/PageUp/PageDown navigation); a deliberate fix
  ensures bare Space/Enter/Tab never submit a phantom offer — only
  value-changing keys schedule the settle (gold-master fix #2).
- **The side picker** is a keyboard-navigable radiogroup.
- **Drop zone** (`EvidenceBoard`): `role="button"`, `tabIndex=0`,
  Enter/Space open the file picker; Space is prevented from
  scrolling the sheet.

## Screen readers — semantics and live regions

- Every icon-only control has an `aria-label`; decorative glyphs are
  `aria-hidden`.
- Feed cards are real links with descriptive labels:
  `aria-label={`${argument} — ${status} market`}`.
- The wallet pill announces status changes; the slider announces
  offers; **ActivityToasts** render in an `aria-live` region (max 3,
  never blocking).
- Receipts read as labeled artifacts (`Receipt Nº …: topic`); status
  text is real text, not color alone.
- `ResolutionStamp` carries `aria-label` with its text.

## Reduced motion — a first-class mode

- CSS kill-switch: `prefers-reduced-motion: reduce` zeroes animation
  and transition durations and freezes breath/glow layers at a calm
  constant opacity (stillness, not a frozen mid-pulse).
- JS half: `MotionConfig reducedMotion="user"` wraps the entire tree
  — every framer-motion animation defers to the OS setting.
- The motion engine reads the media query live, writes
  `--attn-focus: 0` (no spotlight follow), and components check
  `snap.reducedMotion` for choreographies (evidence anchoring,
  receipt assembly) — stillness users get the outcome, not the
  theater.
- `scroll-behavior: auto` under reduced motion.

## Contrast — readability never sacrifices to aesthetics

- Body text is `#f5f5f7` on `#050505` — the strongest pairing OLED
  allows.
- Muted tiers were tuned to stay AA-legible on black. Since RC-3 the
  ink system has exactly seven tiers (documented in
  `app/globals.css`): informational text never sits below the
  `text-white/50` tier — 5.30:1 on `#050505`, above the WCAG AA
  4.5:1 threshold — and the `text-white/35` and `text-white/25`
  tiers never carry information (icons, ghost separators only).
  The `label-micro` family sits exactly on the `/50` floor with wide
  tracking; metadata rows pair mono uppercase with `0.16em`–`0.3em`
  tracking so they remain readable at 9–10 px.
- Volatile numbers use tabular numerals (`.tnum`) — no shimmer
  jitter while counting.
- Gold (`#efc98a`/`#f7dcab`) and violet (`#a78bfa`/`#c9baff`) inks
  on black exceed AA at the sizes they are used.

## Focus visibility

- Global `:focus-visible` ring: 1.5 px violet at 70% opacity,
  3 px offset — visible on every surface, including glass.
- Inputs add a glow ring (`input:focus-visible`) in addition to the
  outline.
- Focus is trapped in sheets/modals and restored on close (popover
  focus-restore is the one known marginal case — returns to `body`;
  documented in [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)).

## Touch targets

- `@media (pointer: coarse)` enforces `min-height: 44px` on
  `.touch-target` elements (WCAG 2.5.8) — dense desktop chrome is
  untouched on fine pointers.
- Primary actions (wallet, share, CTA) are ≥44 px everywhere;
  `whileTap` feedback acknowledges touch.

## Motion sensitivity beyond reduced-motion

- No parallax, no auto-playing carousels, no large-scale movement —
  the most motion a resting surface makes is a 3–6 px breath.
- The canvas density and glow follow performance/battery state, and
  everything pauses when the tab is hidden.

## Language and content

- Errors speak in full sentences with next steps (no codes alone).
- The demo explicitly says when it is a demo (`DEVELOPMENT`,
  adapter labels) — honest state communication is an accessibility
  feature.

## How to verify

1. Keyboard-only: unplug the mouse, walk `/` → create → arena →
   resolve → receipt → wall. Every control reachable, every dialog
   escapable.
2. Screen reader: check the live region (toasts), the slider offers,
   and the wallet pill with VoiceOver/NVDA.
3. Reduced motion: OS-level enable, reload — the room is calm but
   complete (verified in shipped code and prior-session evidence;
   see KNOWN_LIMITATIONS note 5 for the sandbox's limitation).
4. 200% zoom and 390 px width: no horizontal overflow (audited at
   both breakpoints in the gold-master pass).
