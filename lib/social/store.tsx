"use client";

/* ── Receipts · Social Market Engine · store ─────────────────────────
   The heartbeat of the floor. One provider, one tick loop, one event
   bus. Everything the product feels — probability drift, crowd joins,
   fresh arguments, activity toasts — flows from here.

   Architecture rules honored:
   · No engine imports. The Truth Engine is not touched by this file.
   · No adapter imports. The social layer never talks to a chain.
   · Immutable updates: every tick produces new market objects, so
     memoized cards only re-render when THEIR market actually moved.
   · Persistence: the world survives refreshes, minutes intact.       */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ActivityEvent, FeedMarket, World } from "./types";
import { CROWD_NAMES, ROSTER } from "./roster";
import {
  hashStr,
  loadWorld,
  mulberry32,
  resetWorld,
  saveWorld,
  seedWorld,
  crowdStakeOf,
} from "./world";

const TICK_MS = 2400;
const TOAST_MS = 4600;
const MAX_TOASTS = 3;

interface SocialValue {
  hydrated: boolean;
  world: World | null;
  /** ISO clock tick for countdowns — shared so cards don't each run intervals. */
  now: number;
  toasts: ActivityEvent[];
  activity: ActivityEvent[];
  dismissToast: (id: string) => void;
  toggleFollow: (handle: string) => void;
  /** A visitor joined a pool — optimistic, local, honest ("you" joins). */
  joinMarket: (marketId: string, side: "YES" | "NO") => void;
  /** A visitor posted to the discussion — optimistic, local. */
  postComment: (marketId: string, body: string, quotesEvidence: string | null) => void;
  /** Attach evidence from the drop zone — runs the anchoring choreography. */
  attachEvidence: (marketId: string, card: { kind: string; title: string; detail: string; source: string }) => void;
  /** A reaction got clicked — optimistic, local. */
  react: (marketId: string, threadId: string, kind: "insight" | "shield" | "flame", isReply?: boolean, replyId?: string) => void;
  resetSocial: () => void;
}

const SocialContext = createContext<SocialValue | null>(null);

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/** Clone one market immutably inside a world array. */
function patchMarket(world: World, id: string, fn: (m: FeedMarket) => FeedMarket): World {
  return { ...world, markets: world.markets.map((m) => (m.id === id ? fn(m) : m)) };
}

export function SocialProvider({ children }: { children: ReactNode }) {
  const [world, setWorld] = useState<World | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [toasts, setToasts] = useState<ActivityEvent[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const worldRef = useRef<World | null>(null);
  const tickRef = useRef(0);

  /* ── hydrate the world once ── */
  useEffect(() => {
    const t0 = Date.now();
    const w = loadWorld() ?? seedWorld(t0);
    worldRef.current = w;
    setWorld(w);
    setHydrated(true);
    setNow(t0);
  }, []);

  const pushEvent = useCallback((kind: ActivityEvent["kind"], lead: string, context: string, marketId: string | null) => {
    const ev: ActivityEvent = { id: nextId("ev"), kind, lead, context, marketId, at: Date.now() };
    setActivity((a) => [ev, ...a].slice(0, 40));
    setToasts((t) => [ev, ...t].slice(0, MAX_TOASTS + 1));
  }, []);

  /* ── toast expiry — one quiet interval ── */
  useEffect(() => {
    const iv = window.setInterval(() => {
      const cutoff = Date.now() - TOAST_MS;
      setToasts((t) => (t.some((x) => x.at < cutoff) ? t.filter((x) => x.at >= cutoff) : t));
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(iv);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  /* ── persistence — debounced, quiet ── */
  useEffect(() => {
    if (!hydrated) return;
    const iv = window.setInterval(() => {
      if (worldRef.current) saveWorld(worldRef.current);
    }, 8000);
    return () => window.clearInterval(iv);
  }, [hydrated]);

  /* ── THE TICK — the floor breathes ── */
  useEffect(() => {
    if (!hydrated) return;
    const iv = window.setInterval(() => {
      const w = worldRef.current;
      if (!w) return;
      tickRef.current += 1;
      const t = tickRef.current;
      const nowMs = Date.now();
      const rng = mulberry32((hashStr(`tick-${t}`) ^ nowMs) >>> 0);

      const live = w.markets.filter((m) => m.status !== "RESOLVED");
      if (live.length === 0) return;

      // 1–2 markets stir per tick
      const stirred = new Set<string>();
      const stirCount = 1 + (rng() > 0.55 ? 1 : 0);
      for (let i = 0; i < stirCount; i++) stirred.add(live[Math.floor(rng() * live.length)].id);

      let markets = w.markets.map((m) => {
        if (!stirred.has(m.id)) return m;
        // probability random-walk with mean reversion toward its anchor
        const anchor = m.yesProb;
        const pull = (50 - anchor) * 0.012;
        const drift = m.momentum * (0.6 + rng() * 1.6) + (rng() * 2 - 1) * 1.4 + pull;
        const yesProb = Math.min(96, Math.max(4, anchor + drift));
        const momentum = Math.max(-1, Math.min(1, m.momentum * 0.85 + (rng() * 2 - 1) * 0.5));
        return {
          ...m,
          yesProb,
          momentum,
          lastActivityAt: nowMs,
        };
      });

      // a join lands every ~3 ticks
      if (t % 3 === 0 && live.length > 0) {
        const target = live[Math.floor(rng() * live.length)];
        if (target.status === "LIVE" && target.endsAt > nowMs) {
          const who = CROWD_NAMES[Math.floor(rng() * CROWD_NAMES.length)];
          const stake = Math.round((0.03 + rng() * rng() * 0.9) * 100) / 100;
          const side: "YES" | "NO" = target.yesProb > 50 && rng() > 0.35 ? "YES" : rng() > 0.5 ? "YES" : "NO";
          markets = markets.map((m) =>
            m.id === target.id
              ? {
                  ...m,
                  crowd: [{ handle: who.handle, name: who.name, side, stakeSOL: stake, joinedAt: nowMs }, ...m.crowd].slice(0, 14),
                  poolSOL: m.poolSOL + stake,
                  lastActivityAt: nowMs,
                }
              : m,
          );
          if (rng() > 0.55) {
            pushEvent("JOIN", `${who.name} (${who.handle}) joined the pool`, target.argument, target.id);
          }
        }
      }

      // milestones — pools crossing round numbers
      if (t % 4 === 1) {
        const m = markets.find((x) => x.status === "LIVE" && x.poolSOL > 2 && x.poolSOL % 1 < 0.06);
        if (m && rng() > 0.5) {
          pushEvent("MILESTONE", `Pool crossed ${Math.floor(m.poolSOL)} SOL`, m.argument, m.id);
        }
      }

      // evidence arrives rarely, discussion more often
      if (t % 7 === 3) {
        const target = live[Math.floor(rng() * live.length)];
        if (target.status === "LIVE") {
          pushEvent("EVIDENCE", "New evidence submitted", target.argument, target.id);
        }
      }
      if (t % 5 === 2) {
        const target = live[Math.floor(rng() * live.length)];
        const ppl = ROSTER[Math.floor(rng() * ROSTER.length)];
        pushEvent(
          target.status === "NEGOTIATING" ? "ODDS" : "ODDS",
          `${ppl.name} moved ${target.yesProb > 50 ? "YES" : "NO"} to ${Math.round(target.yesProb)}%`,
          target.argument,
          target.id,
        );
      }

      // a fresh argument hits the floor every ~9 ticks while the queue lasts
      let world2: World = { ...w, markets };
      if (t % 9 === 5 && w.queue.length > 0) {
        const [incoming, ...rest] = w.queue;
        const fresh: FeedMarket = {
          ...incoming,
          id: `m-${2000 + w.markets.length + Math.floor(rng() * 90)}`,
          createdAt: nowMs,
          endsAt: nowMs + (18 + Math.floor(rng() * 40)) * 3600_000,
          lastActivityAt: nowMs,
        };
        world2 = { ...world2, markets: [fresh, ...world2.markets], queue: rest };
        pushEvent("NEW_ARGUMENT", "Fresh argument hit the floor", fresh.argument, fresh.id);
      }

      // the visitor counter breathes
      world2 = {
        ...world2,
        statsBase: {
          participantsToday: world2.statsBase.participantsToday + (rng() > 0.4 ? 1 : 0),
          receiptsToday: world2.statsBase.receiptsToday,
        },
      };

      worldRef.current = world2;
      setWorld(world2);
    }, TICK_MS);
    return () => window.clearInterval(iv);
  }, [hydrated, pushEvent]);

  /* ── actions ── */

  const toggleFollow = useCallback((handle: string) => {
    setWorld((w) => {
      if (!w) return w;
      const has = w.following.includes(handle);
      const following = has ? w.following.filter((h) => h !== handle) : [handle, ...w.following];
      const next = { ...w, following };
      worldRef.current = next;
      saveWorld(next);
      return next;
    });
    const p = ROSTER.find((r) => r.handle === handle);
    if (p) {
      pushEvent("JOIN", `You followed ${p.name} (${handle})`, `${p.followers + 1} followers · reputation ${p.reputation}`, null);
    }
  }, [pushEvent]);

  const joinMarket = useCallback(
    (marketId: string, side: "YES" | "NO") => {
      const stake = 0.1;
      setWorld((w) => {
        if (!w) return w;
        const next = patchMarket(w, marketId, (m) => ({
          ...m,
          crowd: [{ handle: "@you", name: "You", side, stakeSOL: stake, joinedAt: Date.now() }, ...m.crowd].slice(0, 14),
          poolSOL: m.poolSOL + stake,
          lastActivityAt: Date.now(),
        }));
        worldRef.current = next;
        saveWorld(next);
        return next;
      });
      const w = worldRef.current;
      const m = w?.markets.find((x) => x.id === marketId);
      if (m) pushEvent("JOIN", `You entered the pool · ${side} · 0.10 SOL`, m.argument, marketId);
    },
    [pushEvent],
  );

  const postComment = useCallback(
    (marketId: string, body: string, quotesEvidence: string | null) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      setWorld((w) => {
        if (!w) return w;
        const next = patchMarket(w, marketId, (m) => ({
          ...m,
          discussion: [
            {
              id: nextId("th"),
              handle: "@you",
              name: "You",
              body: trimmed,
              time: Date.now(),
              pinned: false,
              mod: false,
              quotesEvidence,
              reactions: { insight: 0, shield: 0, flame: 0 },
              replies: [],
            },
            ...m.discussion,
          ],
          lastActivityAt: Date.now(),
        }));
        worldRef.current = next;
        saveWorld(next);
        return next;
      });
      pushEvent("EVIDENCE", "You posted to the discussion", trimmed.slice(0, 64), marketId);
    },
    [pushEvent],
  );

  const attachEvidence = useCallback(
    (marketId: string, card: { kind: string; title: string; detail: string; source: string }) => {
      setWorld((w) => {
        if (!w) return w;
        const next = patchMarket(w, marketId, (m) => ({
          ...m,
          evidence: [
            {
              id: nextId("ev"),
              kind: card.kind as FeedMarket["evidence"][number]["kind"],
              title: card.title,
              detail: card.detail,
              source: card.source,
              time: Date.now(),
              verified: true,
              anchor: `0x${hashStr(card.title + Date.now()).toString(16).padStart(8, "0")}${hashStr(marketId).toString(16).padStart(8, "0")}`.slice(0, 18),
            },
            ...m.evidence,
          ],
          lastActivityAt: Date.now(),
        }));
        worldRef.current = next;
        saveWorld(next);
        return next;
      });
      const w = worldRef.current;
      const m = w?.markets.find((x) => x.id === marketId);
      pushEvent("EVIDENCE", "Evidence anchored — verified on-chain", m?.argument ?? "", marketId);
    },
    [pushEvent],
  );

  const react = useCallback(
    (marketId: string, threadId: string, kind: "insight" | "shield" | "flame", isReply = false, replyId?: string) => {
      setWorld((w) => {
        if (!w) return w;
        const next = patchMarket(w, marketId, (m) => ({
          ...m,
          discussion: m.discussion.map((th) => {
            if (isReply) {
              return {
                ...th,
                replies: th.replies.map((r) =>
                  r.id === replyId ? { ...r, reactions: { ...r.reactions, [kind]: r.reactions[kind] + 1 } } : r,
                ),
              };
            }
            return th.id === threadId ? { ...th, reactions: { ...th.reactions, [kind]: th.reactions[kind] + 1 } } : th;
          }),
        }));
        worldRef.current = next;
        saveWorld(next);
        return next;
      });
    },
    [],
  );

  const resetSocial = useCallback(() => {
    resetWorld();
    const w = seedWorld(Date.now());
    worldRef.current = w;
    setWorld(w);
    setToasts([]);
    setActivity([]);
  }, []);

  const value = useMemo<SocialValue>(
    () => ({
      hydrated,
      world,
      now,
      toasts,
      activity,
      dismissToast,
      toggleFollow,
      joinMarket,
      postComment,
      attachEvidence,
      react,
      resetSocial,
    }),
    [hydrated, world, now, toasts, activity, dismissToast, toggleFollow, joinMarket, postComment, attachEvidence, react, resetSocial],
  );

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export function useSocial(): SocialValue {
  const ctx = useContext(SocialContext);
  if (!ctx) throw new Error("useSocial must be used inside <SocialProvider>.");
  return ctx;
}

/** Convenience: a market by id from the living world. */
export function useFeedMarket(id: string | undefined): FeedMarket | null {
  const { world } = useSocial();
  return useMemo(() => (id && world ? world.markets.find((m) => m.id === id) ?? null : null), [id, world]);
}
