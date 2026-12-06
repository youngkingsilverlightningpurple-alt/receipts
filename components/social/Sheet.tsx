"use client";

/* ── Receipts · Social layer · BottomSheet + EmptyState ──────────────
   Mobile-first bottom sheet (drag to dismiss, backdrop, glass) that
   becomes a centered modal on desktop. And the empty-state art rule:
   every empty screen teaches, invites, never bores.                    */

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { EASE } from "@/lib/motion";

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  /* Focus + scroll discipline: the sheet owns the room while it is open.
     Focus enters the panel, Tab stays inside, the page behind sleeps. */
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      (panel.querySelector<HTMLElement>("[data-autofocus], button, [href], input, textarea, select") ?? panel).focus({ preventScroll: true });
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>("button, [href], input, textarea, select, [tabindex]:not([tabindex='-1'])")
      ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
      if (focusables.length === 0) {
        e.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !panel.contains(active)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (active === last || !panel.contains(active)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = bodyOverflow;
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 bg-obsidian/70 backdrop-blur-sm"
            style={{ WebkitBackdropFilter: "blur(10px)" }}
          />
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 700) onClose();
            }}
            initial={{ y: "100%", opacity: 0.6, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: "100%", opacity: 0.4, transition: { duration: 0.28, ease: EASE } }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className={`glass-deep relative z-10 w-full ${maxWidth} rounded-t-[28px] px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-3 overscroll-contain sm:rounded-[28px] sm:pb-6`}
            ref={panelRef}
            tabIndex={-1}
            style={{ boxShadow: "0 -30px 90px -30px rgba(0,0,0,0.95), inset 0 1px 0 rgba(255,255,255,0.08)" }}
          >
            {/* grab handle (mobile affordance) */}
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="mb-5 flex items-center justify-between">
              <p className="font-mono text-[10px] tracking-[0.3em] text-white/50">{title.toUpperCase()}</p>
              <button
                type="button"
                onClick={onClose}
                className="grid h-9 w-9 place-items-center rounded-full text-white/50 transition-colors duration-300 hover:bg-white/[0.06] hover:text-white"
                aria-label="Close"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
                  <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── empty states that are art, never boring ───────────────────────── */

export function EmptyState({
  title,
  body,
  action,
  variant = "search",
}: {
  title: string;
  body: string;
  action?: ReactNode;
  variant?: "search" | "quiet" | "receipts";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE }}
      className="relative mx-auto max-w-md overflow-hidden rounded-[28px] px-8 py-14 text-center"
      style={{
        background: "linear-gradient(160deg, rgba(255,255,255,0.03), rgba(255,255,255,0.008) 60%, rgba(255,255,255,0.02))",
        border: "1px dashed rgba(255,255,255,0.14)",
      }}
    >
      {/* orbiting glyphs — quiet constellation */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <motion.span
          className="absolute left-1/2 top-10 -translate-x-1/2 text-violet-neon/50"
          animate={{ y: [0, -8, 0], rotate: [0, 4, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-9 w-9">
            <path d="M6 3.5h12v16.2l-2.4-1.8-2.4 1.8-2.4-1.8-2.4 1.8L6 19.7V3.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M9 8h6M9 11.4h6M9 14.8h3.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </motion.span>
        {variant === "search" && (
          <>
            <motion.span
              className="absolute left-[22%] top-[46%] text-white/25"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </motion.span>
            <motion.span
              className="absolute right-[20%] top-[30%] text-gold-soft/40"
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
            </motion.span>
          </>
        )}
        <span className="absolute left-1/2 top-[120px] h-24 w-64 -translate-x-1/2 rounded-full bg-violet-electric/[0.07] blur-2xl" />
      </div>

      <p className="relative mt-14 font-display text-[19px] font-medium tracking-tight text-white/90">{title}</p>
      <p className="relative mx-auto mt-2.5 max-w-[30ch] text-[13px] leading-relaxed text-white/50">{body}</p>
      {action && <div className="relative mt-7 flex justify-center">{action}</div>}
    </motion.div>
  );
}
