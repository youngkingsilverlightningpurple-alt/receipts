/* ── Receipts · Truth Engine · Deterministic proof anchors ───────────
   Everything the engine signs is content-derived. The same bytes
   always produce the same anchor — which is exactly what the
   "VERIFY PROOF" interaction on the receipt recomputes.
   (Demo scope: deterministic FNV-1a commitment, not an ed25519
   signature. The architecture is transaction-ready: swap this module
   for a real signer without touching any other layer.)                 */

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** FNV-1a 32-bit, hex — fast, deterministic, dependency-free.
    Internal building block of the anchors below. */
function fnv1a(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/**
 * A composite 32-hex anchor: four independent FNV passes over the
 * input and length-prefixed variants, concatenated. Deterministic.
 */
export function anchorFor(input: string): string {
  const p1 = fnv1a(input);
  const p2 = fnv1a(`${input.length}:${input}`);
  const p3 = fnv1a(`${p1}:${input}`);
  const p4 = fnv1a(`${p2}|${p3}|receipts.truth.engine`);
  return `${p1}${p2}${p3}${p4}`;
}

/** 44-char base58-style id — the shape of a Solana signature. */
export function signatureLike(seed: string): string {
  const hex = anchorFor(seed);
  let out = "";
  let cursor = 0;
  while (out.length < 44) {
    const chunk = fnv1a(`${seed}:${cursor}`);
    const n = parseInt(chunk, 16);
    out += BASE58[n % 58] + BASE58[Math.floor(n / 58) % 58] + BASE58[Math.floor(n / 3366) % 58];
    cursor++;
  }
  // Ellipsize in UI; keep the full id in data.
  return out.slice(0, 44);
}

/** Short display form: "5Kd9xR7vN2pQz…aQf7Y" style. */
export function shortProof(anchor: string): string {
  return `${anchor.slice(0, 12)}…${anchor.slice(-5)}`;
}
