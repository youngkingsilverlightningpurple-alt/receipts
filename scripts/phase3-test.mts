/* ── Phase 3 · Market Adapter contract tests ──────────────────────────
   Verifies the REAL INTEGRATION promises of the pm-AMM phase:

   A) Both adapters satisfy the same MarketAdapter interface
   B) DemoAdapter full lifecycle → LIVE → settle → verify (3-layer proof)
   C) DemoAdapter refund path → REFUNDED status
   D) Failure injection: publish fails once, state stays valid, retry lands
   E) Idempotency: duplicate submissions replay, never re-burn
   F) verifyProof negatives: tampered hash / missing tx → explained, no throw
   G) Persistence round-trip: chain state survives serialization; old markets load
   H) Receipt chain sealing: proof commits to chain facts (v2 content)
   I) Config resolution: development forces demo; pmamm needs a live network
   J) PmAmmAdapter: typed errors before any chain contact; real RPC reachable
   K) LIVE devnet probe: real RPC responds (skipped gracefully offline)

   Run: bun scripts/phase3-test.mts   (or: npm run test:adapter)          */

import { DemoAdapter } from "../lib/adapter/demo";
import { PmAmmAdapter } from "../lib/adapter/pmamm";
import { DEFAULT_CONFIG, resolveConfig, type ReceiptsConfig } from "../lib/adapter/config";
import { toAdapterError, AdapterError } from "../lib/adapter/errors";
import type { MarketAdapter, CreateMarketRequest } from "../lib/adapter/types";
import { createMarket } from "../lib/engine/market";
import {
  openResolution, submitEvidence, postChallenge, attestQuorum, closeChallenge, finalize,
} from "../lib/engine/resolution";
import { submitOffer, agree } from "../lib/engine/negotiation";
import { generateReceipt, verifyReceipt, attachReceiptChain } from "../lib/engine/receipt";
import { CANONICAL_SCENARIO } from "../lib/engine/scenarios";
import type { Market } from "../lib/engine/types";

let failures = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) console.log(`  ✓ ${name}${extra ? ` — ${extra}` : ""}`);
  else {
    failures++;
    console.error(`  ✗ FAIL: ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

const cfgDemo: ReceiptsConfig = { ...DEFAULT_CONFIG, adapter: "demo", network: "development", demoFailures: false };
const cfgDemoFragile: ReceiptsConfig = { ...cfgDemo, demoFailures: true };
const cfgPmamm: ReceiptsConfig = { ...DEFAULT_CONFIG, adapter: "pmamm", network: "devnet", rpcUrl: "https://api.devnet.solana.com", demoFailures: false };

function demoRequest(market: Market): CreateMarketRequest {
  return {
    marketId: market.id,
    receiptNo: market.no,
    argument: market.argument,
    category: market.category,
    rules: market.rules,
    creator: market.creator,
    initialOdds: market.initialOdds,
    seededOdds: market.seededOdds,
    participants: [
      { id: market.participants[0].id, handle: market.participants[0].handle, side: market.participants[0].side, openOdds: market.participants[0].openOdds, stakeSOL: market.participants[0].stake },
      { id: market.participants[1].id, handle: market.participants[1].handle, side: market.participants[1].side, openOdds: market.participants[1].openOdds, stakeSOL: market.participants[1].stake },
    ],
  };
}

/** Drive a market from CREATED to LIVE through the adapter. */
async function driveToLive(adapter: MarketAdapter, market: Market): Promise<Market> {
  const created = await adapter.createMarket(demoRequest(market));
  market = { ...market, chain: { adapter: adapter.id, network: adapter.config().network, marketAddress: created.marketAddress, vaultAddress: null, settlementAddress: null, signatures: { create: created.signature }, chainStatus: "PENDING", confirmedAt: created.confirmedAt } };

  market = { ...market, status: "NEGOTIATING" };
  market = submitOffer(market, market.participants[0].id, 58, Date.now());
  market = submitOffer(market, market.participants[1].id, 52, Date.now());
  market = agree(market);

  await adapter.lockNegotiation({ marketId: market.id, agreedOdds: market.finalOdds!, mode: "NEGOTIATED", closedBy: "MUTUAL_AGREEMENT" });
  const total = market.participants.reduce((s, p) => s + p.stake, 0);
  const seed = await adapter.seedLiquidity({ marketId: market.id, totalSOL: total, participants: [demoRequest(market).participants[0], demoRequest(market).participants[1]], odds: market.finalOdds! });
  const pub = await adapter.publishMarket({ marketId: market.id, marketAddress: created.marketAddress, vaultAddress: seed.vaultAddress, odds: market.finalOdds!, seedOddsBps: market.finalOdds! * 100 });

  market = {
    ...market,
    status: "LIVE",
    vault: { seededAt: seed.confirmedAt, amountEachSOL: market.participants[0].stake, participants: [market.participants[0].id, market.participants[1].id], address: seed.vaultAddress },
    chain: { ...market.chain!, signatures: { create: created.signature, lock: "lock-sig", seed: seed.signature, publish: pub.signature }, chainStatus: "LIVE", confirmedAt: pub.confirmedAt },
  };
  return market;
}

/* ── A · contract ─────────────────────────────────────────────────── */
console.log("\nA) Adapter contract — same interface, two implementations");
{
  const demo: MarketAdapter = new DemoAdapter(cfgDemo);
  const pmamm: MarketAdapter = new PmAmmAdapter(cfgPmamm);
  for (const m of [demo, pmamm]) {
    const required = ["createMarket", "lockNegotiation", "seedLiquidity", "publishMarket", "fetchMarket", "fetchPositions", "settle", "refund", "close", "fetchTransaction", "verifyProof", "subscribeMarket", "setSigner", "getSigner", "isLiveChain", "config"] as const;
    check(`${m.id} implements every required method`, required.every((k) => typeof (m as unknown as Record<string, unknown>)[k] === "function"));
  }
  check("demo is not a live chain", demo.isLiveChain() === false);
  check("pmamm is a live chain", pmamm.isLiveChain() === true);
  check("demo network development", demo.config().network === "development");
  check("pmamm network devnet", pmamm.config().network === "devnet");
}

/* ── B · demo lifecycle → LIVE → settle → verify ──────────────────── */
console.log("\nB) DemoAdapter lifecycle — create → lock → seed → publish → settle");
{
  const adapter = new DemoAdapter(cfgDemo);
  let m = createMarket(CANONICAL_SCENARIO, { no: "0042" });
  m = await driveToLive(adapter, m);
  check("status LIVE after publish", m.status === "LIVE");
  check("chain facts attached", !!m.chain?.signatures.publish && !!m.chain?.marketAddress);

  const snap = await adapter.fetchMarket(m.chain!.marketAddress!);
  check("fetchMarket returns LIVE snapshot", snap?.chainStatus === "LIVE", snap?.chainStatus);
  const positions = await adapter.fetchPositions(m.chain!.marketAddress!);
  check("positions carry both stakes", positions.length === 2 && positions[0].stakeSOL === 0.05);

  // resolve → settle
  m = openResolution(m);
  m = postChallenge(m, { challenger: "@DEXSCEPTIC", bondSOL: 0.02, claim: "stale" });
  CANONICAL_SCENARIO.evidenceScript.forEach((e) => m = submitEvidence(m, e));
  m = closeChallenge(m, "DISMISSED");
  m = attestQuorum(m);
  m = finalize(m);
  check("engine RESOLVED (payout)", m.resolution?.kind === "PAYOUT");

  const settle = await adapter.settle({
    marketId: m.id, kind: "PAYOUT", winnerId: m.resolution!.winnerId, winnerAddress: "VaultAddr11111111111111111111111111111111",
    payoutSOL: m.resolution!.payout!.amountSOL, refundEachSOL: null, refundAddresses: [],
  });
  check("settlement confirmed", settle.signature.length === 44);
  const settledSnap = await adapter.fetchMarket(m.chain!.marketAddress!);
  check("chain status SETTLED", settledSnap?.chainStatus === "SETTLED");

  const { market: minted, receipt } = generateReceipt({ ...m, chain: { ...m.chain!, settlementAddress: settle.settlementAddress, chainStatus: "SETTLED", signatures: { ...m.chain!.signatures, settle: settle.signature } } }, Date.now(), {
    network: cfgDemo.network, adapter: "demo", marketAddress: m.chain!.marketAddress!, settlementAddress: settle.settlementAddress,
    transactionSignature: settle.signature, createSignature: m.chain!.signatures.create!, seedSignature: m.chain!.signatures.seed ?? null,
    publishSignature: m.chain!.signatures.publish ?? null, explorerUrl: null, confirmationTime: settle.confirmedAt, proofIdentifier: "RECEIPTS|SETTLE|v1|kind=PAYOUT",
  });
  check("minted status RECEIPT_GENERATED", minted.status === "RECEIPT_GENERATED");
  check("receipt proof verifies (v2 content)", verifyReceipt(receipt).ok);

  const proof = await adapter.verifyProof({
    marketId: m.id,
    receiptHashOk: verifyReceipt(receipt).ok,
    settlementSignature: receipt.chain!.transactionSignature,
    createSignature: receipt.chain!.createSignature,
    marketAddress: receipt.chain!.marketAddress,
  });
  check("THREE-LAYER PROOF VERIFIED", proof.ok, `hash:${proof.receiptHashOk} tx:${proof.txOk} market:${proof.marketOk}`);
}

/* ── C · demo refund path ─────────────────────────────────────────── */
console.log("\nC) DemoAdapter refund path — the invariant, on the ledger");
{
  const adapter = new DemoAdapter(cfgDemo);
  let m = createMarket(CANONICAL_SCENARIO, { no: "0043" });
  m = await driveToLive(adapter, m);
  m = openResolution(m);
  CANONICAL_SCENARIO.evidenceScript.forEach((e) => m = submitEvidence(m, e));
  m = attestQuorum(m);
  m = finalize(m, { simulateFailure: true });
  check("guard failure → REFUND", m.resolution?.kind === "REFUND");

  const refund = await adapter.refund({
    marketId: m.id, kind: "REFUND", winnerId: null, winnerAddress: null,
    payoutSOL: null, refundEachSOL: m.resolution!.refund!.amountEachSOL, refundAddresses: ["A", "B"],
  });
  const snap = await adapter.fetchMarket(m.chain!.marketAddress!);
  check("chain status REFUNDED", snap?.chainStatus === "REFUNDED", refund.signature.slice(0, 10) + "…");
}

/* ── D · failure injection + recovery ─────────────────────────────── */
console.log("\nD) Failure injection — publish fails once, retry lands, nothing corrupts");
{
  const adapter = new DemoAdapter(cfgDemoFragile);
  let m = createMarket(CANONICAL_SCENARIO, { no: "0044" });
  const created = await adapter.createMarket(demoRequest(m));
  m = { ...m, chain: { adapter: "demo", network: "development", marketAddress: created.marketAddress, vaultAddress: null, settlementAddress: null, signatures: { create: created.signature }, chainStatus: "PENDING", confirmedAt: created.confirmedAt }, status: "NEGOTIATING" };
  m = submitOffer(m, m.participants[0].id, 58);
  m = submitOffer(m, m.participants[1].id, 52);
  m = agree(m);

  let threw = false;
  try {
    await adapter.publishMarket({ marketId: m.id, marketAddress: created.marketAddress, vaultAddress: null, odds: m.finalOdds!, seedOddsBps: 5500 });
  } catch (e) {
    threw = e instanceof AdapterError && e.code === "CONFIRMATION_FAILED" && e.retryable;
  }
  check("first publish fails (typed, retryable)", threw);

  const snapAfterFail = await adapter.fetchMarket(created.marketAddress);
  check("state after failure stays valid (not LIVE)", snapAfterFail?.chainStatus !== "LIVE");

  const retry = await adapter.publishMarket({ marketId: m.id, marketAddress: created.marketAddress, vaultAddress: null, odds: m.finalOdds!, seedOddsBps: 5500 });
  check("retry publish succeeds", !!retry.signature);
  const snapAfterRetry = await adapter.fetchMarket(created.marketAddress);
  check("state LIVE after retry", snapAfterRetry?.chainStatus === "LIVE");
}

/* ── E · idempotency ──────────────────────────────────────────────── */
console.log("\nE) Idempotency — duplicate submission replays, never re-burns");
{
  const adapter = new DemoAdapter(cfgDemo);
  const m = createMarket(CANONICAL_SCENARIO, { no: "0045" });
  const first = await adapter.createMarket(demoRequest(m));
  const second = await adapter.createMarket(demoRequest(m));
  check("duplicate create returns same signature", first.signature === second.signature);
  check("duplicate create returns same market address", first.marketAddress === second.marketAddress);

  const lockA = await adapter.lockNegotiation({ marketId: m.id, agreedOdds: 55, mode: "NEGOTIATED", closedBy: "MUTUAL_AGREEMENT" });
  const lockB = await adapter.lockNegotiation({ marketId: m.id, agreedOdds: 55, mode: "NEGOTIATED", closedBy: "MUTUAL_AGREEMENT" });
  check("duplicate lock replays", lockA.signature === lockB.signature);
}

/* ── F · verifyProof negatives ────────────────────────────────────── */
console.log("\nF) verifyProof negatives — failures explained, never thrown");
{
  const adapter = new DemoAdapter(cfgDemo);
  const m = createMarket(CANONICAL_SCENARIO, { no: "0046" });
  const created = await adapter.createMarket(demoRequest(m));

  const tampered = await adapter.verifyProof({ marketId: m.id, receiptHashOk: false, settlementSignature: created.signature, createSignature: created.signature, marketAddress: created.marketAddress });
  check("tampered hash explained", !tampered.ok && tampered.reasons.some((r) => r.includes("hash")));

  const noTx = await adapter.verifyProof({ marketId: m.id, receiptHashOk: true, settlementSignature: null, createSignature: created.signature, marketAddress: created.marketAddress });
  check("missing settlement explained", !noTx.ok && noTx.txOk === false);
  check("market layer still passes with real commitment", noTx.marketOk === true);
}

/* ── G · persistence round-trip ───────────────────────────────────── */
console.log("\nG) Persistence — chain state survives serialization; old markets load");
{
  const adapter = new DemoAdapter(cfgDemo);
  let m = createMarket(CANONICAL_SCENARIO, { no: "0047" });
  m = await driveToLive(adapter, m);
  const roundTrip = JSON.parse(JSON.stringify({ market: m })).market as Market;
  check("chain signatures survive round-trip", roundTrip.chain?.signatures.publish === m.chain?.signatures.publish);
  check("chain status survives", roundTrip.chain?.chainStatus === "LIVE");

  const legacy = { ...roundTrip, chain: undefined, receipt: undefined };
  const legacyRoundTrip = JSON.parse(JSON.stringify({ market: legacy })).market as Market;
  check("pre-Phase-3 market loads with chain === undefined", legacyRoundTrip.chain === undefined && legacyRoundTrip.status === "LIVE");
}

/* ── H · receipt chain sealing ────────────────────────────────────── */
console.log("\nH) Receipt chain sealing — the proof commits to on-chain facts");
{
  const adapter = new DemoAdapter(cfgDemo);
  let m = createMarket(CANONICAL_SCENARIO, { no: "0048" });
  m = await driveToLive(adapter, m);
  m = openResolution(m);
  CANONICAL_SCENARIO.evidenceScript.forEach((e) => m = submitEvidence(m, e));
  m = attestQuorum(m);
  m = finalize(m);

  // Mint WITHOUT chain facts first (interrupted settlement recovery path)
  const first = generateReceipt(m);
  check("v1 receipt verifies without chain", verifyReceipt(first.receipt).ok);

  // Settlement arrives → chain sealed onto the SAME receipt
  const settle = await adapter.settle({ marketId: m.id, kind: "PAYOUT", winnerId: m.resolution!.winnerId, winnerAddress: "X", payoutSOL: 0.0995, refundEachSOL: null, refundAddresses: [] });
  const sealed = attachReceiptChain(first.market, {
    network: cfgDemo.network, adapter: "demo", marketAddress: m.chain!.marketAddress!, settlementAddress: settle.settlementAddress,
    transactionSignature: settle.signature, createSignature: m.chain!.signatures.create!, seedSignature: null, publishSignature: null,
    explorerUrl: null, confirmationTime: settle.confirmedAt, proofIdentifier: "RECEIPTS|SETTLE|v1",
  });
  check("sealed receipt exists", !!sealed.receipt);
  check("sealed proof commits to chain facts (content v2)", verifyReceipt(sealed.receipt!).ok && sealed.receipt!.content.includes(settle.signature));
  check("sealed market history stays explicit", sealed.history.length > first.market.history.length);
}

/* ── I · config resolution ────────────────────────────────────────── */
console.log("\nI) Config — pmamm cannot run on development; demo default holds");
{
  const cfg = resolveConfig();
  check("default config is demo + development", cfg.adapter === "demo" && cfg.network === "development");
  const forced = new PmAmmAdapter({ ...cfgPmamm, network: "development" });
  check("pmamm adapter flags missing RPC via typed error", (() => {
    try {
      void (forced as unknown as { conn(): unknown }).conn();
      return false;
    } catch (e) {
      return e instanceof AdapterError && e.code === "ADAPTER_UNAVAILABLE";
    }
  })());
}

/* ── J · PmAmmAdapter typed errors before chain contact ───────────── */
console.log("\nJ) PmAmmAdapter — typed failures, human messages, no stacks");
{
  const adapter = new PmAmmAdapter(cfgPmamm);
  let threw = false;
  let code = "";
  try {
    const { Keypair } = await import("@solana/web3.js");
    void Keypair.generate(); // web3.js loads in the runtime
    await adapter.createMarket({
      marketId: "MKT-test", receiptNo: "0099", argument: "x", category: "OPEN", rules: "r", creator: "@t",
      initialOdds: { yes: 60, no: 40 }, seededOdds: 52,
      participants: [
        { id: "a", handle: "@a", side: "YES", openOdds: 60, stakeSOL: 0.05 },
        { id: "b", handle: "@b", side: "NO", openOdds: 40, stakeSOL: 0.05 },
      ],
    });
  } catch (e) {
    threw = true;
    code = e instanceof AdapterError ? e.code : "?";
  }
  check("no wallet → WALLET_NOT_CONNECTED (typed)", threw && code === "WALLET_NOT_CONNECTED", code);

  const mapped = toAdapterError(new Error("User rejected the request"));
  check("wallet rejection maps to WALLET_REJECTED", mapped.code === "WALLET_REJECTED" && mapped.retryable);
  const mapped2 = toAdapterError(new TypeError("Failed to fetch"));
  check("network failure maps to RPC_UNAVAILABLE", mapped2.code === "RPC_UNAVAILABLE" && mapped2.retryable);
  const mapped3 = toAdapterError(new Error("Block height exceeded"));
  check("blockhash expiry maps to BLOCKHASH_EXPIRED", mapped3.code === "BLOCKHASH_EXPIRED");
  const mapped4 = toAdapterError(new Error("insufficient lamports for rent"));
  check("insufficient balance maps to INSUFFICIENT_BALANCE", mapped4.code === "INSUFFICIENT_BALANCE");
}

/* ── K · LIVE devnet probe ────────────────────────────────────────── */
console.log("\nK) LIVE RPC probe — devnet reachable from this build");
{
  try {
    const { Connection } = await import("@solana/web3.js");
    const conn = new Connection("https://api.devnet.solana.com", "confirmed");
    const version = await Promise.race([
      conn.getVersion(),
      new Promise<null>((r) => setTimeout(() => r(null), 8000)),
    ]);
    if (version) {
      check("devnet RPC responds (real network)", true, `solana-core ${version["solana-core"]}`);
      const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("finalized");
      check("blockhash pipeline works", blockhash.length > 30 && lastValidBlockHeight > 0);
    } else {
      console.log("  ○ SKIP — devnet unreachable from this environment");
    }
  } catch {
    console.log("  ○ SKIP — devnet unreachable from this environment");
  }
}

console.log(failures === 0 ? "\nALL PHASE-3 ADAPTER TESTS PASSED ✅" : `\n${failures} FAILURES ❌`);
process.exit(failures === 0 ? 0 : 1);
