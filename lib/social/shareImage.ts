/* ── Receipts · Social layer · share image ───────────────────────────
   Renders the receipt as a 1200×630 social card — the OG art — with
   the product's OLED identity: obsidian, violet glow, gold verdict,
   mono rows, barcode. Pure canvas, no dependencies, graceful font
   fallback.                                                            */

export interface ShareReceiptData {
  no: string;
  argument: string;
  verdict: string;
  kind: "PAYOUT" | "REFUND";
  winner: string | null;
  loser: string | null;
  payout: string | null;
  participantsLine: string;
  lockedOdds: number;
  proofShort: string;
  networkLabel: string;
  timestampLabel: string;
  evidenceCount: number;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, seed: number) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  let cx = x;
  for (let i = 0; i < 46 && cx < x + 320; i++) {
    const w = 2 + Math.floor(rand() * 6);
    ctx.fillStyle = `rgba(255,255,255,${0.2 + rand() * 0.4})`;
    ctx.fillRect(cx, y, w, h);
    cx += w + 3;
  }
}

export async function renderShareImage(data: ShareReceiptData): Promise<Blob | null> {
  const W = 1200;
  const Hh = 630;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = Hh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const isPayout = data.kind === "PAYOUT";
  const accent = isPayout ? "239,201,138" : "167,139,250";
  const accentSolid = isPayout ? "#efc98a" : "#a78bfa";

  // obsidian base
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, W, Hh);

  // violet aurora — top left
  const g1 = ctx.createRadialGradient(180, 90, 20, 180, 90, 520);
  g1.addColorStop(0, "rgba(124,92,255,0.28)");
  g1.addColorStop(1, "rgba(124,92,255,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, Hh);

  // gold aurora — bottom right
  const g2 = ctx.createRadialGradient(1020, 560, 20, 1020, 560, 480);
  g2.addColorStop(0, isPayout ? "rgba(239,201,138,0.2)" : "rgba(124,92,255,0.16)");
  g2.addColorStop(1, "rgba(239,201,138,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, Hh);

  // receipt sheet
  const rx = 96;
  const ry = 54;
  const rw = W - 2 * rx;
  const rh = Hh - 2 * ry;
  const sheet = ctx.createLinearGradient(rx, ry, rx + rw * 0.4, ry + rh);
  sheet.addColorStop(0, "rgba(24,24,30,0.96)");
  sheet.addColorStop(1, "rgba(12,12,15,0.97)");
  ctx.fillStyle = sheet;
  roundRect(ctx, rx, ry, rw, rh, 26);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, rx, ry, rw, rh, 26);
  ctx.stroke();

  try {
    await (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready;
  } catch {
    /* fonts API unavailable — fallback stacks still render */
  }

  const display = (weight: number, size: number) =>
    `${weight} ${size}px "Space Grotesk", "Inter", system-ui, sans-serif`;
  const mono = (weight: number, size: number) =>
    `${weight} ${size}px "IBM Plex Mono", ui-monospace, monospace`;

  // header — glyph + receipt no
  ctx.strokeStyle = accentSolid;
  ctx.lineWidth = 2.4;
  const gx = rx + 40;
  const gy = ry + 44;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + 26, gy);
  ctx.lineTo(gx + 26, gy + 34);
  ctx.lineTo(gx + 19, gy + 28);
  ctx.lineTo(gx + 13, gy + 34);
  ctx.lineTo(gx + 7, gy + 28);
  ctx.lineTo(gx, gy + 34);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gx + 6, gy + 10);
  ctx.lineTo(gx + 20, gy + 10);
  ctx.moveTo(gx + 6, gy + 17);
  ctx.lineTo(gx + 20, gy + 17);
  ctx.stroke();

  ctx.font = mono(600, 17);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(`RECEIPT Nº ${data.no}`, gx + 44, gy + 12);

  ctx.font = mono(400, 13);
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.textAlign = "right";
  ctx.fillText(data.networkLabel, rx + rw - 40, gy + 10);
  ctx.textAlign = "left";

  // dashed rule
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(rx + 40, gy + 44);
  ctx.lineTo(rx + rw - 40, gy + 44);
  ctx.stroke();
  ctx.setLineDash([]);

  // argument
  ctx.font = display(600, 34);
  ctx.fillStyle = "#ffffff";
  const argLines = wrapText(ctx, `“${data.argument}”`, rw - 120);
  let y = gy + 44 + 52;
  for (const line of argLines) {
    ctx.fillText(line, rx + 40, y);
    y += 42;
  }

  // participants row
  ctx.font = mono(400, 14);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillText(data.participantsLine.toUpperCase(), rx + 40, y + 14);
  y += 52;

  // verdict panel
  const vy = y;
  const vh = 108;
  ctx.fillStyle = `rgba(${accent},0.08)`;
  roundRect(ctx, rx + 40, vy, rw - 80, vh, 18);
  ctx.fill();
  ctx.strokeStyle = `rgba(${accent},0.4)`;
  ctx.lineWidth = 1.4;
  roundRect(ctx, rx + 40, vy, rw - 80, vh, 18);
  ctx.stroke();

  ctx.font = mono(500, 12);
  ctx.fillStyle = `rgba(${accent},0.85)`;
  ctx.fillText(isPayout ? "FINAL OUTCOME — PAID THE TRUTH TAX" : "FINAL DISPOSITION — REFUND INVARIANT HELD", rx + 64, vy + 30);

  ctx.font = display(600, 24);
  ctx.fillStyle = isPayout ? "#f7dcab" : "#ffffff";
  const verdictLines = wrapText(ctx, data.verdict, rw - 140);
  let vyy = vy + 62;
  for (const line of verdictLines.slice(0, 2)) {
    ctx.fillText(line, rx + 64, vyy);
    vyy += 30;
  }

  // bottom meta rows
  const metaY = vy + vh + 30;
  ctx.font = mono(400, 12.5);
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.fillText(`LOCKED AT`, rx + 40, metaY);
  ctx.fillStyle = accentSolid;
  ctx.fillText(`${data.lockedOdds}%`, rx + 40 + 110, metaY);
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.fillText(`EVIDENCE`, rx + 40 + 180, metaY);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(`${data.evidenceCount} SNAPSHOTS`, rx + 40 + 274, metaY);
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.fillText(`PROOF`, rx + 40 + 430, metaY);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillText(data.proofShort, rx + 40 + 492, metaY);

  ctx.fillStyle = "rgba(255,255,255,0.32)";
  ctx.fillText(data.timestampLabel, rx + 40, metaY + 24);

  // barcode + brand
  barcode(ctx, rx + rw - 40 - 320, ry + rh - 58, 30, data.no.charCodeAt(0) * 7919);
  ctx.font = mono(500, 12);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillText("RECEIPTS · EVERY ARGUMENT LEAVES A RECEIPT", rx + 40, ry + rh - 38);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 0.95);
  });
}

export async function downloadShareImage(data: ShareReceiptData, filename: string): Promise<boolean> {
  try {
    const blob = await renderShareImage(data);
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}
