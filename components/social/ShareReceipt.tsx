"use client";

/* ── Receipts · Social layer · the Share experience ──────────────────
   The receipt becomes social currency. Copy link, copy proof,
   download the share card, X / Telegram / Discord — each with a
   quiet confirmation choreography. Nothing cheap: no confetti spam,
   just the artifact doing its job.

   Works with EITHER source of truth:
   · the Truth Engine receipt (engine market)
   · a social-world resolution card (feed market)                      */

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { EASE } from "@/lib/motion";
import { IconChat, IconCheck, IconCopy, IconDownload, IconSend, IconShare, IconXPost, IconLink, IconAnchor } from "./icons";
import { downloadShareImage, type ShareReceiptData } from "@/lib/social/shareImage";

type CopyState = "idle" | "done";

function ShareButton({
  label,
  icon: Icon,
  onClick,
  href,
  tone = "quiet",
  done,
  disabled = false,
  doneLabel = "Copied",
  delay = 0,
}: {
  label: string;
  icon: (p: { className?: string }) => React.ReactElement;
  onClick?: () => void | Promise<void>;
  href?: string;
  tone?: "quiet" | "primary" | "gold";
  done?: boolean;
  disabled?: boolean;
  /** The word the button speaks when the action has landed. */
  doneLabel?: string;
  delay?: number;
}) {
  const cls =
    tone === "primary"
      ? "btn-primary-bg text-white shadow-[0_0_0_1px_rgba(167,139,250,0.4),0_8px_26px_-8px_rgba(124,92,255,0.6)]"
      : tone === "gold"
        ? "btn-gold-bg text-obsidian shadow-[0_0_0_1px_rgba(247,220,171,0.5),0_8px_26px_-8px_rgba(239,201,138,0.5)]"
        : "text-white/75 bg-white/[0.045] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] hover:bg-white/[0.09] hover:text-white";

  const inner = (
    <>
      {done ? <IconCheck className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
      <span className="font-sans text-[13px] font-medium">{done ? doneLabel : label}</span>
    </>
  );

  const baseCls = `flex h-11 items-center justify-center gap-2.5 rounded-full px-5 transition-all duration-400 ${cls} ${disabled ? "cursor-not-allowed opacity-50" : ""}`;

  if (href) {
    return (
      <motion.a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.4, ease: EASE }}
        className={baseCls}
        aria-disabled={disabled || undefined}
      >
        {inner}
      </motion.a>
    );
  }
  return (
    <motion.button
      type="button"
      onClick={() => {
        if (disabled) return;
        void onClick?.();
      }}
      whileHover={{ y: disabled ? 0 : -2 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      transition={{ duration: 0.4, ease: EASE }}
      className={baseCls}
      disabled={disabled}
    >
      {inner}
    </motion.button>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export default function ShareReceipt({
  data,
  shareUrlBase,
}: {
  data: ShareReceiptData;
  /** Absolute origin, resolved on the client, e.g. https://host/receipt */
  shareUrlBase: string;
}) {
  const [linkDone, setLinkDone] = useState<CopyState>("idle");
  const [proofDone, setProofDone] = useState<CopyState>("idle");
  const [imgDone, setImgDone] = useState<CopyState>("idle");
  const [dcDone, setDcDone] = useState<CopyState>("idle");
  const [exporting, setExporting] = useState(false);

  /* The share link carries the receipt itself — compact JSON in the URL,
     base64url-free (transparent, debuggable). No server, no database:
     whoever opens the link sees THE receipt that was shared, not their
     own engine state. Same fields the share card renders. */
  const payload = {
    no: data.no,
    arg: data.argument,
    v: data.verdict,
    k: data.kind,
    w: data.winner,
    l: data.loser,
    p: data.payout,
    ppl: data.participantsLine,
    odds: data.lockedOdds,
    proof: data.proofShort,
    net: data.networkLabel,
    t: data.timestampLabel,
    ev: data.evidenceCount,
  };
  const shareUrl = `${shareUrlBase}?r=${encodeURIComponent(JSON.stringify(payload))}`;
  const shareText = `“${data.argument}” — settled. ${data.verdict}. Receipt Nº ${data.no} · proof ${data.proofShort}`;

  const onCopyLink = async () => {
    if (await copyText(shareUrl)) {
      setLinkDone("done");
      window.setTimeout(() => setLinkDone("idle"), 2200);
    }
  };

  const onCopyProof = async () => {
    if (await copyText(`RECEIPT-${data.no} · PROOF ${data.proofShort} · ${shareUrl}`)) {
      setProofDone("done");
      window.setTimeout(() => setProofDone("idle"), 2200);
    }
  };

  const onDownload = async () => {
    setExporting(true);
    const ok = await downloadShareImage(data, `receipt-${data.no}.png`);
    setExporting(false);
    if (ok) {
      setImgDone("done");
      window.setTimeout(() => setImgDone("idle"), 2400);
    }
  };

  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  const tgHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
  // Discord has no web intent — copy + open, the honest path. Its own
  // confirmation state: "Copy link ✓" never speaks for Discord's copy.
  const onDiscord = async () => {
    await copyText(`${shareText} ${shareUrl}`);
    window.open("https://discord.com/channels/@me", "_blank", "noopener,noreferrer");
    setDcDone("done");
    window.setTimeout(() => setDcDone("idle"), 2200);
  };

  return (
    <div
      className="relative overflow-hidden rounded-[28px] px-6 py-6 sm:px-8"
      style={{
        background: "linear-gradient(160deg, rgba(255,255,255,0.045), rgba(255,255,255,0.012) 55%, rgba(255,255,255,0.03))",
        border: "1px solid rgba(255,255,255,0.09)",
        backdropFilter: "blur(22px)",
        WebkitBackdropFilter: "blur(22px)",
        boxShadow: "0 30px 70px -30px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.07)",
      }}
    >
      {/* head */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="grid h-10 w-10 place-items-center rounded-2xl"
            style={{ background: "linear-gradient(150deg, rgba(124,92,255,0.25), rgba(255,255,255,0.05))", boxShadow: "inset 0 0 0 1px rgba(167,139,250,0.4)" }}
          >
            <IconShare className="h-4.5 w-4.5 text-violet-neon" />
          </span>
          <div>
            <p className="font-display text-[16px] font-medium tracking-tight text-white/90">
              Make it social currency.
            </p>
            <p className="mt-0.5 font-mono text-[9px] tracking-[0.26em] text-white/40">
              SHARE THE RECEIPT · LET THE INTERNET REMEMBER
            </p>
          </div>
        </div>
        <AnimatePresence>
          {exporting && (
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="font-mono text-[9px] tracking-[0.26em] text-gold-soft/90"
            >
              RENDERING SHARE CARD…
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* actions — stagger in, the sheet unfolds */}
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true }}
        variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }}
        className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3"
      >
        {[
          <ShareButton key="link" label="Copy link" icon={IconLink} onClick={onCopyLink} done={linkDone === "done"} />,
          <ShareButton key="proof" label="Copy proof" icon={IconAnchor} onClick={onCopyProof} done={proofDone === "done"} />,
          <ShareButton key="img" label={imgDone === "done" ? "Saved" : exporting ? "Rendering…" : "Download image"} icon={IconDownload} onClick={onDownload} done={imgDone === "done"} doneLabel="Saved" disabled={exporting} />,
          <ShareButton key="x" label="Share on X" icon={IconXPost} href={xHref} />,
          <ShareButton key="tg" label="Telegram" icon={IconSend} href={tgHref} />,
          <ShareButton key="dc" label="Discord" icon={IconChat} onClick={onDiscord} done={dcDone === "done"} doneLabel="Copied — paste it in Discord" />,
        ].map((btn, i) => (
          <motion.div
            key={i}
            variants={{
              hidden: { opacity: 0, y: 14, filter: "blur(4px)" },
              show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.5, ease: EASE } },
            }}
          >
            {btn}
          </motion.div>
        ))}
      </motion.div>

      <div className="rule-dashed mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-4">
        <span className="flex min-w-0 items-center gap-2 font-mono text-[10px] tracking-[0.18em] text-white/45">
          <IconCopy className="h-3.5 w-3.5" />
          <span className="tnum truncate">{shareUrl}</span>
        </span>
        <span className="font-mono text-[9px] tracking-[0.26em] text-white/45">
          1200×630 CARD · PROOF INCLUDED
        </span>
      </div>
    </div>
  );
}
