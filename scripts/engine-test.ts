/* ── Truth Engine · integration test ─────────────────────────────────
   Exercises every lifecycle path:
   A) negotiated agreement → payout receipt (canonical scenario)
   B) negotiated agreement → payout receipt (Auren/Alex quarterly)
   C) stalled negotiation → SEEDED FALLBACK → payout receipt
   D) verification failure → REFUND invariant (no wrongful payment)
   E) guard ledger is explicit; illegal transitions throw
   F) receipt integrity: verify passes; tampering breaks the proof     */

import { createMarket, createCustomMarket, MarketError } from "../lib/engine/market";
import { CANONICAL_SCENARIO, QUARTERLY_SCENARIO, SCENARIOS } from "../lib/engine/scenarios";
import type { Market, Scenario } from "../lib/engine/types";
import {
  submitOffer, agree, fallbackToSeed, commitToVault,
  currentPositions, canAgree, meetPoint, MAX_COUNTERS,
} from "../lib/engine/negotiation";
import {
  openResolution, submitEvidence, postChallenge, attestQuorum,
  closeChallenge, finalize, evaluateGuards, settlementFor,
} from "../lib/engine/resolution";
import { generateReceipt, verifyReceipt } from "../lib/engine/receipt";
import { STATUS_ORDER } from "../lib/engine/types";

let failures = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) {
    console.log(`  ✓ ${name}${extra ? ` — ${extra}` : ""}`);
  } else {
    failures++;
    console.error(`  ✗ FAIL: ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

const T0 = 1765000000000; // fixed demo clock
const at = (ms: number) => T0 + ms;

function resolveToReceipt(scenario: Scenario, m: Market, t0: number, opts: { simulateFailure?: boolean } = {}) {
  let x = openResolution(m, t0 + 120_000);
  check("status RESOLVING", x.status === "RESOLVING", `window opened`);

  // a challenger posts a bond, then the evidence holds
  x = postChallenge(x, { challenger: "@DEXSCEPTIC", bondSOL: 0.02, claim: "Source snapshot is stale" }, t0 + 140_000);
  check("challenge posted, OPEN", x.challenges[0]?.status === "OPEN");

  scenario.evidenceScript.forEach((e, i) => {
    x = submitEvidence(x, { label: e.label, title: e.title, detail: e.detail, source: e.source, verified: e.verified }, t0 + 150_000 + i * 1000);
  });
  check("evidence count", x.evidence.length === scenario.evidenceScript.length, `${x.evidence.length} entries, all anchored`);
  check("evidence anchored", x.evidence.every((e) => e.anchor.length === 32));

  x = closeChallenge(x, "DISMISSED", t0 + 200_000);
  check("challenge dismissed", x.challenges[0]?.status === "DISMISSED");
  x = attestQuorum(x, t0 + 210_000);
  check("quorum attested", x.quorum.attested === x.quorum.required, `${x.quorum.attested}/${x.quorum.required}`);

  const guards = evaluateGuards(x, opts, t0 + 220_000);
  console.log(`    guards → ${guards.map((g) => `${g.id}:${g.passed ? "PASS" : "FAIL"}`).join(" ")}`);

  x = finalize(x, opts, t0 + 220_000);
  check("status RESOLVED", x.status === "RESOLVED", x.resolution?.kind ?? "?");

  const { market, receipt } = generateReceipt(x, t0 + 230_000);
  check("status RECEIPT_GENERATED", market.status === "RECEIPT_GENERATED");
  check("receipt id", receipt.id === `RCP-${receipt.no}`, receipt.id);
  const v = verifyReceipt(receipt);
  check("receipt proof verifies", v.ok, receipt.proof.slice(0, 12) + "…");
  // tamper
  const tampered = { ...receipt, content: receipt.content.replace(/"stake":0.05/, '"stake":0.99') };
  check("tampered receipt FAILS verification", !verifyReceipt(tampered).ok);
  return { market, receipt };
}

/* ── A · canonical, negotiated ────────────────────────────────────── */
console.log("\nA) Canonical scenario — negotiated agreement → payout");
{
  const s = CANONICAL_SCENARIO;
  let m = createMarket(s, { at: at(0) });
  check("factory mints CREATED", m.status === "CREATED", `${m.id} · Nº ${m.no}`);
  check("explicit history begins", m.history.length === 1 && m.history[0].from === "DRAFT" && m.history[0].to === "CREATED");

  // negotiation
  m = { ...m, status: "NEGOTIATING" };
  check("positions start at open odds", JSON.stringify(currentPositions(m)) === JSON.stringify({ a: 70, b: 40 }), "a=70 b=40");
  m = submitOffer(m, "alex", 66, at(10_000));
  m = submitOffer(m, "mara", 45, at(20_000));
  m = submitOffer(m, "alex", 60, at(30_000));
  check("counter counter raises", currentPositions(m).a === 60 && currentPositions(m).b === 45, "a=60 b=45");
  check("counters used tracked", (m.negotiation.countersUsed["alex"] ?? -1) === 1 && (m.negotiation.countersUsed["mara"] ?? -1) === 0);
  m = submitOffer(m, "mara", 52, at(40_000));
  check("canAgree at |60−52|=8", canAgree(m), "gap 8 ≤ threshold 8");
  m = agree(m, at(50_000));
  check("LOCKED at midpoint", m.finalOdds === 56 && m.negotiation.closedBy === "MUTUAL_AGREEMENT", `locked ${m.finalOdds}%`);
  check("both accepted", m.negotiation.acceptedBy["alex"] === true && m.negotiation.acceptedBy["mara"] === true);
  m = commitToVault(m, at(90_000));

  const { receipt } = resolveToReceipt(s, m, at(0));
  check("winner is Mara (NO)", receipt.outcome.winner?.name === "Mara", receipt.outcome.winner?.payout ?? "?");
  check("loser honored, not humiliated", receipt.outcome.loser?.note.includes("RESPECT EARNED") ?? false);
  check("payout math 0.0995", receipt.outcome.winner?.payout === "0.0995 SOL", settlementFor(m, "mara").label);
}

/* ── B · Auren/Alex quarterly (spec example) ──────────────────────── */
console.log("\nB) Quarterly scenario (spec example: Auren 65% vs Alex 40%)");
{
  const s = QUARTERLY_SCENARIO;
  let m = createMarket(s, { at: at(0) });
  m = { ...m, status: "NEGOTIATING" };
  check("open odds 65/40", m.initialOdds.yes === 65 && m.initialOdds.no === 40, "Auren 65 · Alex 40");
  const trace: Array<[string, number]> = [["auren", 62], ["alex", 45], ["auren", 58]];
  trace.forEach(([pid, prob], i) => { m = submitOffer(m, pid, prob, at(10_000 * (i + 1))); });
  check("trace 65→58, gap 13", !canAgree(m), "no meet yet");
  m = submitOffer(m, "alex", 52, at(50_000));
  check("canAgree |58−52|=6", canAgree(m));
  m = agree(m, at(60_000));
  check("LOCKED at 55", m.finalOdds === 55, "65 → 55 → LOCKED");
  m = commitToVault(m, at(90_000));
  const { receipt } = resolveToReceipt(s, m, at(0));
  check("winner is Auren (YES) — engine picks per scenario", receipt.outcome.winner?.name === "Auren", receipt.outcome.winner?.payout ?? "?");
}

/* ── C · seeded fallback path ──────────────────────────────────────── */
console.log("\nC) Stalled negotiation → seeded fallback (demo cannot die)");
{
  const s = CANONICAL_SCENARIO;
  let m = createMarket(s, { at: at(0) });
  m = { ...m, status: "NEGOTIATING" };
  m = submitOffer(m, "alex", 88, at(10_000));
  m = submitOffer(m, "mara", 15, at(20_000));
  m = submitOffer(m, "alex", 95, at(30_000));
  check("counter cap tracked", (m.negotiation.countersUsed["alex"] ?? -1) === 1);
  // second counter exhausts the allowance (opening + 2 counters)
  m = submitOffer(m, "alex", 99, at(40_000));
  check("alex exhausted MAX_COUNTERS", (m.negotiation.countersUsed["alex"] ?? -1) === MAX_COUNTERS, "2 counters used");
  let threw = false;
  try { m = submitOffer(m, "alex", 100, at(55_000)); } catch { threw = true; }
  check("third counter throws", threw);
  m = fallbackToSeed(m, at(60_000));
  check("fallback locks at seed", m.status === "LOCKED" && m.finalOdds === s.seededOdds && m.negotiation.mode === "FALLBACK_SEEDED", `seeded ${m.finalOdds}%`);
  check("closedBy SEEDED_FALLBACK", m.negotiation.closedBy === "SEEDED_FALLBACK");
  m = commitToVault(m, at(90_000));
  const { receipt } = resolveToReceipt(s, m, at(0));
  check("fallback receipt still settles", receipt.outcome.winner?.name === "Mara");
  check("receipt records fallback mode", receipt.finalOdds.mode === "FALLBACK_SEEDED");
}

/* ── D · refund invariant ──────────────────────────────────────────── */
console.log("\nD) Refund invariant — verification failure forces refund");
{
  const s = CANONICAL_SCENARIO;
  let m = createMarket(s, { at: at(0) });
  m = { ...m, status: "NEGOTIATING" };
  m = submitOffer(m, "alex", 60, at(10_000));
  m = submitOffer(m, "mara", 52, at(20_000));
  m = agree(m, at(30_000));
  m = commitToVault(m, at(90_000));
  m = openResolution(m, at(120_000));
  s.evidenceScript.forEach((e, i) => {
    m = submitEvidence(m, { label: e.label, title: e.title, detail: e.detail, source: e.source, verified: e.verified }, at(150_000 + i * 1000));
  });
  m = attestQuorum(m, at(210_000));
  const { market, receipt } = (() => {
    const g = finalize(m, { simulateFailure: true }, at(220_000));
    check("status RESOLVED (refund)", g.status === "RESOLVED");
    check("resolution kind REFUND", g.resolution?.kind === "REFUND", g.resolution?.method);
    check("method INVARIANT_REFUND", g.resolution?.method === "INVARIANT_REFUND");
    check("no payout object", g.resolution?.payout === null);
    const rf = g.resolution?.refund ?? null;
    check(
      "refund to both, full stakes",
      rf !== null &&
        rf.toIds.includes("alex") &&
        rf.toIds.includes("mara") &&
        rf.amountsSOL?.alex === 0.05 &&
        rf.amountsSOL?.mara === 0.05 &&
        rf.amountEachSOL === 0.05,
      `each stake returns to its own owner`,
    );
    const r = generateReceipt(g, at(230_000));
    return r;
  })();
  check("refund receipt minted", receipt.outcome.kind === "REFUND", receipt.id);
  check("refund receipt has no winner", receipt.outcome.winner === null);
  check("refund receipt verifies", verifyReceipt(receipt).ok);
  check("invariant copy present", market.resolution?.rationale.includes("never wrongfully pay") ?? false);
}

/* ── E · illegal transitions throw ────────────────────────────────── */
console.log("\nE) State machine discipline");
{
  const s = CANONICAL_SCENARIO;
  const m = createMarket(s, { at: at(0) });
  let threw = false;
  try { finalize(m as never); } catch { threw = true; }
  check("finalize from CREATED throws", threw);
  threw = false;
  try { commitToVault(m as never); } catch { threw = true; }
  check("commit from CREATED throws", threw);
  check("lifecycle order complete", STATUS_ORDER.length === 8 && STATUS_ORDER[0] === "DRAFT" && STATUS_ORDER[7] === "RECEIPT_GENERATED");
  const s2 = SCENARIOS.length;
  check("scenario registry", s2 === 4, `${s2} scenarios`);
}

/* ── F · receipt immutability & integrity ─────────────────────────── */
console.log("\nF) Receipt integrity");
{
  const s = CANONICAL_SCENARIO;
  let m = createMarket(s, { at: at(0) });
  m = { ...m, status: "NEGOTIATING" };
  m = submitOffer(m, "alex", 58, at(10_000));
  m = submitOffer(m, "mara", 52, at(20_000));
  m = agree(m, at(30_000));
  check("direct lock at 55", m.finalOdds === 55);
  m = commitToVault(m, at(90_000));
  const { receipt } = resolveToReceipt(s, m, at(0));
  check("initial beliefs committed", receipt.participants[0].initialBelief === 70 && receipt.participants[1].initialBelief === 40);
  check("final odds committed", receipt.finalOdds.yes === 55 && receipt.finalOdds.mode === "NEGOTIATED");
  check("evidence committed", receipt.evidence.count === 3 && receipt.evidence.sources.length === 2, receipt.evidence.sources.join(", "));
  check("resolution method recorded", receipt.resolutionMethod === "QUORUM_ATTESTED");
  check("timestamp is ISO", !Number.isNaN(Date.parse(receipt.timestamp)), receipt.timestamp);
  check("proof 44 chars", receipt.proof.length === 44, receipt.proof);
}

/* ── G0 · the front door rejects what it cannot settle ─────────────── */
console.log("\nG0) Input guards — blank and oversized claims never mint");
{
  let threwBlank = false;
  try {
    createCustomMarket("   \n\t  ", { at: at(0) });
  } catch (e) {
    threwBlank = e instanceof MarketError;
  }
  check("blank argument throws MarketError", threwBlank);

  let threwLong = false;
  try {
    createCustomMarket("A".repeat(281), { at: at(0) });
  } catch (e) {
    threwLong = e instanceof MarketError;
  }
  check("oversized argument (>280) throws MarketError", threwLong);

  const edge = createCustomMarket("A".repeat(280), { at: at(0) }); // exactly at the cap
  check("280-character claim mints cleanly", edge.status === "CREATED", edge.argument.length + " chars");
}

/* ── G · custom argument → honest refund, no guessing ─────────────── */
console.log("\nG) Custom argument (no verdict proposal) → refund invariant");
{
  let m = createCustomMarket("Elon Musk will delete his X account this year.", { at: at(0) });
  check("custom market mints", m.status === "CREATED", `${m.id} · ${m.no}`);
  check("no verdict proposal attached", m.verdictProposal === null);
  check("rules carry the invariant", m.rules.includes("never wrongfully pay"));
  m = { ...m, status: "NEGOTIATING" };
  m = submitOffer(m, "you", 55, at(10_000));
  m = submitOffer(m, "them", 50, at(20_000));
  m = agree(m, at(30_000));
  check("custom market locks", m.status === "LOCKED", `${m.finalOdds}%`);
  m = commitToVault(m, at(90_000));
  m = openResolution(m, at(120_000));
  // generic script: snapshot verified, cross-check NOT reproduced
  m = submitEvidence(m, { label: "WINDOW OPEN", title: "Public source snapshot", detail: "First independent source archived on-chain against the drafted rule", source: "Public archive", verified: true }, at(150_000));
  m = submitEvidence(m, { label: "WINDOW MID", title: "Independent cross-check", detail: "Second source attempts to reproduce the first snapshot", source: "Public archive", verified: false }, at(151_000));
  m = attestQuorum(m, at(210_000));
  const guards = evaluateGuards(m, {}, at(220_000));
  check("SOURCE_VERIFIABLE guard fails on unverified cross-check", !guards.find((g) => g.id === "SOURCE_VERIFIABLE")!.passed);
  m = finalize(m, {}, at(220_000));
  check("status RESOLVED (refund)", m.status === "RESOLVED");
  check("REFUND — protocol declines to pay", m.resolution?.kind === "REFUND", m.resolution?.method);
  check("stakes returned in full", m.resolution?.refund?.amountEachSOL === 0.05);
  const { market: minted, receipt } = generateReceipt(m, at(230_000));
  check("refund receipt mints cleanly", receipt.outcome.kind === "REFUND" && receipt.outcome.winner === null);
  check("refund receipt verifies", verifyReceipt(receipt).ok);
  check("market status RECEIPT_GENERATED", minted.status === "RECEIPT_GENERATED");
}

console.log(failures === 0 ? "\nALL ENGINE TESTS PASSED ✅" : `\n${failures} FAILURES ❌`);
process.exit(failures === 0 ? 0 : 1);
