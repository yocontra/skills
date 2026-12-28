#!/usr/bin/env bun
/**
 * Evaluate mobile game portfolio unit economics across ad and revenue services.
 *
 * Computes Hook Rate, Hold Rate, CTR, IPM, Paid/Blended CAC, Net IAP/Sub, Net
 * Cohort Revenue, Net LTV, ROAS, LTV:CAC, primary bottleneck, and a Kill /
 * Iterate / Scale verdict for a single game or a { "games": [...] } batch.
 *
 * Usage: bun run flywheel_eval.ts SNAPSHOT.json [--json] [--require-winner]
 *                                               [--min-spend USD] [--min-installs N] [--scale-installs N]
 * Exit:  0 report generated (or winner found), 1 --require-winner failed, 2 bad input.
 */

import { readFileSync } from "node:fs";

const VERDICT_ORDER: Record<string, number> = {
  SCALE: 0,
  ITERATE_MONETIZE: 1,
  ITERATE_GAME: 2,
  ITERATE_CREATIVE: 3,
  HOLD_NEED_DATA: 4,
  KILL: 5,
};

function round(value: number | null, digits = 4): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function ratio(num: number | null, den: number | null): number | null {
  if (num == null || den == null || den <= 0) return null;
  return num / den;
}

function num(value: unknown, fallback: number | null = null): number | null {
  if (value == null) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

interface GameInput {
  name?: string;
  stage?: string;
  cohortAgeDays?: number;
  spend?: number;
  impressions?: number;
  views3s?: number;
  thruplays?: number;
  clicks?: number;
  installs?: number;
  totalInstalls?: number;
  d1Retention?: number;
  d7Retention?: number;
  d30Retention?: number;
  crashFreeRate?: number;
  storeFeeRate?: number;
  refunds?: number;
  grossIapRevenue?: number;
  netIapRevenue?: number;
  adRevenue?: number;
  variableCost?: number;
  projectedLtvMultiplier?: number;
  creativeBatchesTested?: number;
  targetCpiCeiling?: number;
}

function evaluateGame(entry: GameInput, minSpend = 100, minInstalls = 50, scaleInstalls = 150) {
  if (!entry || typeof entry !== "object" || !entry.name) {
    throw new Error("Each game entry must be an object with a 'name' field");
  }

  const spend = num(entry.spend, 0) ?? 0;
  const impressions = num(entry.impressions, 0) ?? 0;
  const views3s = num(entry.views3s, null);
  const thruplays = num(entry.thruplays, null);
  const clicks = num(entry.clicks, null);
  const installs = num(entry.installs, 0) ?? 0;
  const totalInstalls = num(entry.totalInstalls, null);

  const d1 = num(entry.d1Retention, null);
  const d7 = num(entry.d7Retention, null);
  const d30 = num(entry.d30Retention, null);
  const crashFree = num(entry.crashFreeRate, null);

  const storeFeeRate = num(entry.storeFeeRate, 0.15) ?? 0.15;
  const refunds = num(entry.refunds, 0) ?? 0;
  const grossIap = num(entry.grossIapRevenue, 0) ?? 0;
  const netIap =
    entry.netIapRevenue != null ? (num(entry.netIapRevenue, 0) ?? 0) : grossIap * (1 - storeFeeRate) - refunds;
  const adRevenue = num(entry.adRevenue, 0) ?? 0;
  const variableCost = num(entry.variableCost, 0) ?? 0;

  const netRevenue = netIap + adRevenue - variableCost;
  const netProfit = netRevenue - spend;

  const hookRate = ratio(views3s, impressions);
  const holdRate = ratio(thruplays, views3s);
  const ctr = ratio(clicks, impressions);
  const ipm = impressions > 0 ? (installs / impressions) * 1000 : null;

  const paidCac = ratio(spend, installs);
  const blendedCac = ratio(spend, totalInstalls);
  const netLtv = ratio(netRevenue, installs);
  const roas = ratio(netRevenue, spend);
  const ltvToCac = paidCac && netLtv != null ? netLtv / paidCac : null;

  const mult = num(entry.projectedLtvMultiplier, null);
  const projectedLtv = mult != null && netLtv != null ? netLtv * mult : null;
  const projectedRoas = mult != null && roas != null ? roas * mult : null;

  const batches = num(entry.creativeBatchesTested, 1) ?? 1;
  const cpiCeiling = num(entry.targetCpiCeiling, null);
  const cohortAgeDays = num(entry.cohortAgeDays, null);

  let bottleneck = "none";
  if (crashFree != null && crashFree < 0.995) {
    bottleneck = "stability";
  } else if (hookRate != null && hookRate < 0.25) {
    bottleneck = "hook";
  } else if (holdRate != null && holdRate < 0.18) {
    bottleneck = "hold";
  } else if (d1 != null && d1 < 0.35) {
    bottleneck = "retention_d1";
  } else if (d7 != null && d7 < 0.12) {
    bottleneck = "retention_d7";
  } else if (roas != null && roas < 1.0) {
    bottleneck = "monetization";
  } else if (
    hookRate != null && hookRate >= 0.3 &&
    holdRate != null && holdRate >= 0.2 &&
    cpiCeiling != null && paidCac != null && paidCac > cpiCeiling
  ) {
    bottleneck = "store_conversion";
  }

  let verdict: string;
  let reason: string;

  if (spend < minSpend || installs < minInstalls) {
    verdict = "HOLD_NEED_DATA";
    reason = `Insufficient sample (spend $${spend.toFixed(0)} < $${minSpend} or installs ${installs} < ${minInstalls})`;
    if (hookRate != null && hookRate < 0.25) {
      reason += `; early Hook Rate ${(hookRate * 100).toFixed(1)}% is low`;
    }
  } else if (cohortAgeDays != null && cohortAgeDays < 7 && mult == null && (roas == null || roas < 1.0)) {
    verdict = "HOLD_NEED_DATA";
    reason = `Immature cohort (age ${cohortAgeDays}d < 7d) without projectedLtvMultiplier; wait for D7 readout before killing or scaling`;
  } else if (
    (batches >= 2 &&
      ((cpiCeiling != null && paidCac != null && paidCac > cpiCeiling) ||
        (roas != null && roas < 0.35))) ||
    (d1 != null && d1 < 0.25) ||
    (roas != null && roas < 0.5 && d7 != null && d7 < 0.08)
  ) {
    verdict = "KILL";
    if (d1 != null && d1 < 0.25) {
      reason = `D1 retention ${(d1 * 100).toFixed(1)}% is below 25% kill floor`;
    } else if (roas != null && roas < 0.5 && d7 != null && d7 < 0.08) {
      reason = `ROAS ${(roas * 100).toFixed(1)}% with D7 retention ${(d7 * 100).toFixed(1)}% fails Gate 3`;
    } else {
      reason = `Failed CPI/ROAS after ${batches} creative batches (CAC $${paidCac?.toFixed(2) ?? "n/a"}, ROAS ${roas != null ? `${(roas * 100).toFixed(1)}%` : "n/a"})`;
    }
  } else if (
    netLtv != null && paidCac != null && netLtv > paidCac &&
    installs >= scaleInstalls &&
    (d1 == null || d1 >= 0.35) &&
    (d7 == null || d7 >= 0.12) &&
    (crashFree == null || crashFree >= 0.995)
  ) {
    verdict = "SCALE";
    reason = `Net LTV $${netLtv.toFixed(2)} exceeds Paid CAC $${paidCac.toFixed(2)} (ROAS ${((roas ?? 0) * 100).toFixed(1)}%) with healthy retention and stability`;
  } else if (crashFree != null && crashFree < 0.995) {
    verdict = "ITERATE_GAME";
    reason = `Crash-free rate ${(crashFree * 100).toFixed(2)}% is below 99.5%`;
  } else if (
    batches < 2 &&
    ((hookRate != null && hookRate < 0.25) || (holdRate != null && holdRate < 0.18))
  ) {
    verdict = "ITERATE_CREATIVE";
    reason = `Creative funnel leak (Hook ${hookRate != null ? `${(hookRate * 100).toFixed(1)}%` : "n/a"}, Hold ${holdRate != null ? `${(holdRate * 100).toFixed(1)}%` : "n/a"}) with only ${batches} batch tested`;
  } else if ((d1 != null && d1 < 0.35) || (d7 != null && d7 < 0.12)) {
    verdict = "ITERATE_GAME";
    reason = `Retention below target (D1 ${d1 != null ? `${(d1 * 100).toFixed(1)}%` : "n/a"}, D7 ${d7 != null ? `${(d7 * 100).toFixed(1)}%` : "n/a"})`;
  } else if (roas != null && roas >= 0.5 && roas < 1.0) {
    verdict = "ITERATE_MONETIZE";
    reason = `Healthy retention but ROAS ${(roas * 100).toFixed(1)}% is below 100%; tune pricing, paywall, rewarded ads, or ASO CR`;
  } else if (installs < scaleInstalls && netLtv != null && paidCac != null && netLtv > paidCac) {
    verdict = "HOLD_NEED_DATA";
    reason = `Early positive ROAS (${((roas ?? 0) * 100).toFixed(1)}%), need >= ${scaleInstalls} installs before scaling`;
  } else {
    verdict = "ITERATE_MONETIZE";
    reason = `ROAS ${roas != null ? `${(roas * 100).toFixed(1)}%` : "n/a"} needs improvement before scaling`;
  }

  return {
    name: entry.name,
    stage: entry.stage ?? null,
    verdict,
    bottleneck,
    reason,
    metrics: {
      spend: round(spend, 2),
      installs,
      totalInstalls,
      hookRate: round(hookRate, 4),
      holdRate: round(holdRate, 4),
      ctr: round(ctr, 4),
      ipm: round(ipm, 2),
      paidCac: round(paidCac, 2),
      blendedCac: round(blendedCac, 2),
      netIapRevenue: round(netIap, 2),
      adRevenue: round(adRevenue, 2),
      variableCost: round(variableCost, 2),
      netRevenue: round(netRevenue, 2),
      netProfit: round(netProfit, 2),
      netLtv: round(netLtv, 2),
      roas: round(roas, 4),
      ltvToCac: round(ltvToCac, 4),
      projectedLtv: round(projectedLtv, 2),
      projectedRoas: round(projectedRoas, 4),
      d1Retention: round(d1, 4),
      d7Retention: round(d7, 4),
      d30Retention: round(d30, 4),
      crashFreeRate: round(crashFree, 4),
    },
  };
}

function parseArgs(argv: string[]): { file: string; json: boolean; requireWinner: boolean; minSpend: number; minInstalls: number; scaleInstalls: number } {
  let json = false;
  let requireWinner = false;
  let minSpend = 100;
  let minInstalls = 50;
  let scaleInstalls = 150;
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") json = true;
    else if (arg === "--require-winner") requireWinner = true;
    else if (arg === "--min-spend") {
      const value = Number(argv[++i]);
      if (!Number.isFinite(value) || value < 0) throw new Error("--min-spend must be a non-negative number");
      minSpend = value;
    } else if (arg === "--min-installs") {
      const value = Number(argv[++i]);
      if (!Number.isFinite(value) || value < 0) throw new Error("--min-installs must be a non-negative number");
      minInstalls = value;
    } else if (arg === "--scale-installs") {
      const value = Number(argv[++i]);
      if (!Number.isFinite(value) || value < 0) throw new Error("--scale-installs must be a non-negative number");
      scaleInstalls = value;
    } else if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run flywheel_eval.ts SNAPSHOT.json [--json] [--require-winner] [--min-spend USD] [--min-installs N] [--scale-installs N]");
      process.exit(0);
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length !== 1) {
    throw new Error("Expected exactly one snapshot JSON file path");
  }
  return { file: positional[0], json, requireWinner, minSpend, minInstalls, scaleInstalls };
}

function main(): void {
  let parsed;
  try {
    parsed = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  let data: { games?: GameInput[] } & GameInput;
  try {
    data = JSON.parse(readFileSync(parsed.file, "utf8")) as typeof data;
  } catch (err) {
    console.error(`Failed to read JSON ${parsed.file}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  const entries = Array.isArray(data?.games)
    ? data.games
    : data && typeof data === "object"
      ? [data]
      : null;

  if (!entries || entries.length === 0) {
    console.error("Snapshot JSON must be a game object or contain a non-empty 'games' array");
    process.exit(2);
  }

  let results;
  try {
    results = entries.map((entry) => evaluateGame(entry, parsed.minSpend, parsed.minInstalls, parsed.scaleInstalls));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  results.sort((a, b) => {
    const orderDiff = (VERDICT_ORDER[a.verdict] ?? 99) - (VERDICT_ORDER[b.verdict] ?? 99);
    if (orderDiff !== 0) return orderDiff;
    return (b.metrics.roas ?? -1) - (a.metrics.roas ?? -1);
  });

  const totalSpend = results.reduce((sum, r) => sum + (r.metrics.spend ?? 0), 0);
  const totalNetRevenue = results.reduce((sum, r) => sum + (r.metrics.netRevenue ?? 0), 0);
  const winners = results.filter((r) => r.verdict === "SCALE").map((r) => r.name);
  const losers = results.filter((r) => r.verdict === "KILL").map((r) => r.name);

  const report = {
    summary: {
      count: results.length,
      totalSpend: round(totalSpend, 2),
      totalNetRevenue: round(totalNetRevenue, 2),
      portfolioRoas: round(ratio(totalNetRevenue, totalSpend), 4),
      winners,
      losers,
    },
    games: results,
  };

  if (parsed.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `Portfolio: ${report.summary.count} game(s), spend $${report.summary.totalSpend?.toFixed(2)}, ` +
        `net rev $${report.summary.totalNetRevenue?.toFixed(2)}, ` +
        `winners: ${winners.length ? winners.join(", ") : "none"}`,
    );
    for (const g of results) {
      const m = g.metrics;
      const roasText = m.roas != null ? `${(m.roas * 100).toFixed(1)}%` : "n/a";
      const cacText = m.paidCac != null ? `$${m.paidCac.toFixed(2)}` : "n/a";
      const ltvText = m.netLtv != null ? `$${m.netLtv.toFixed(2)}` : "n/a";
      console.log(
        `  [${g.verdict}] ${g.name} | CAC ${cacText} | LTV ${ltvText} | ROAS ${roasText} | ` +
          `bottleneck: ${g.bottleneck} — ${g.reason}`,
      );
    }
  }

  if (parsed.requireWinner && winners.length === 0) process.exit(1);
  process.exit(0);
}

main();
