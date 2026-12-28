#!/usr/bin/env bun
/**
 * Reconcile raw exports from Meta, RevenueCat, AdMob Reporting, client ILRD,
 * App Store Connect downloads, and PostHog into a flywheel_eval.ts snapshot.
 *
 * Deduplicates ASC download buckets with max(downloads), computes net IAP after
 * store fees and refunds, checks ILRD vs AdMob Reporting drift (> 10%), and
 * preserves cohortAgeDays so immature cohorts are not falsely killed.
 *
 * Usage:
 *   bun run reconcile_snapshot.ts --bundle RAW.json [--out SNAPSHOT.json] [--json]
 *
 * Exit: 0 success, 2 bad input.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

interface RawAscRow {
  report_date: string;
  source_type?: string;
  page_type?: string;
  territory?: string;
  device?: string;
  downloads: number;
}

interface RawGame {
  name: string;
  stage?: string;
  cohortAgeDays?: number;
  storeFeeRate?: number;
  meta?: {
    spend?: number;
    impressions?: number;
    views3s?: number;
    thruplays?: number;
    clicks?: number;
    installs?: number;
    creativeBatchesTested?: number;
    targetCpiCeiling?: number;
  };
  revenueCat?: {
    grossIapRevenue?: number;
    netIapRevenue?: number;
    refunds?: number;
  };
  adMobReport?: { totalRevenue?: number };
  ilrd?: { cohortRevenue?: number };
  variableCost?: number;
  ascDownloads?: RawAscRow[];
  postHog?: {
    totalInstalls?: number;
    d1Retention?: number;
    d7Retention?: number;
    d30Retention?: number;
    crashFreeRate?: number;
  };
}

function dedupAscDownloads(rows: RawAscRow[] = []): number {
  const buckets = new Map<string, number>();
  for (const r of rows) {
    const key = [
      String(r.report_date ?? "").slice(0, 10),
      r.source_type ?? "unknown",
      r.page_type ?? "none",
      r.territory ?? "unknown",
      r.device ?? "unknown",
    ].join("\t");
    const prev = buckets.get(key) ?? 0;
    if (r.downloads > prev) buckets.set(key, r.downloads);
  }
  let total = 0;
  for (const val of buckets.values()) total += val;
  return total;
}

function parseArgs(argv: string[]) {
  let bundle: string | null = null;
  let out: string | null = null;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run reconcile_snapshot.ts --bundle RAW.json [--out SNAPSHOT.json] [--json]");
      process.exit(0);
    } else if (arg === "--bundle") bundle = argv[++i] ?? null;
    else if (arg === "--out") out = argv[++i] ?? null;
    else if (arg === "--json") json = true;
    else throw new Error(`Unknown flag: ${arg}`);
  }
  if (!bundle) throw new Error("--bundle RAW.json is required");
  return { bundle, out, json };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  let raw: { games?: RawGame[] } & RawGame;
  try {
    raw = JSON.parse(readFileSync(args.bundle, "utf8")) as typeof raw;
  } catch (err) {
    console.error(`Failed to read JSON ${args.bundle}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  const list = Array.isArray(raw?.games) ? raw.games : raw?.name ? [raw] : [];
  if (list.length === 0) {
    console.error("Bundle JSON must contain a game object or non-empty 'games' array");
    process.exit(2);
  }

  const warnings: string[] = [];
  const games = list.map((g) => {
    const meta = g.meta ?? {};
    const rc = g.revenueCat ?? {};
    const ph = g.postHog ?? {};
    const ascTotal = dedupAscDownloads(g.ascDownloads);
    const admobTotal = g.adMobReport?.totalRevenue ?? null;
    const ilrdCohort = g.ilrd?.cohortRevenue ?? null;

    let adRevenue = ilrdCohort ?? admobTotal ?? 0;
    if (admobTotal !== null && ilrdCohort !== null && admobTotal > 0) {
      const drift = Math.abs(admobTotal - ilrdCohort) / admobTotal;
      if (drift > 0.1) {
        warnings.push(`${g.name}: ILRD ($${ilrdCohort.toFixed(2)}) drifts ${(drift * 100).toFixed(1)}% from AdMob report ($${admobTotal.toFixed(2)})`);
      }
      adRevenue = ilrdCohort;
    } else if (ilrdCohort === null && admobTotal !== null) {
      warnings.push(`${g.name}: using unsegmented AdMob report total (wire client ILRD for cohort-exact attribution)`);
    }

    return {
      name: g.name,
      stage: g.stage ?? null,
      cohortAgeDays: g.cohortAgeDays ?? null,
      spend: meta.spend ?? 0,
      impressions: meta.impressions ?? 0,
      views3s: meta.views3s ?? null,
      thruplays: meta.thruplays ?? null,
      clicks: meta.clicks ?? null,
      installs: meta.installs ?? 0,
      totalInstalls: ph.totalInstalls ?? (ascTotal > 0 ? ascTotal : null),
      ascSettledFirstDownloads: ascTotal,
      d1Retention: ph.d1Retention ?? null,
      d7Retention: ph.d7Retention ?? null,
      d30Retention: ph.d30Retention ?? null,
      crashFreeRate: ph.crashFreeRate ?? null,
      storeFeeRate: g.storeFeeRate ?? 0.15,
      refunds: rc.refunds ?? 0,
      grossIapRevenue: rc.grossIapRevenue ?? 0,
      ...(rc.netIapRevenue != null ? { netIapRevenue: rc.netIapRevenue } : {}),
      adRevenue: Number(adRevenue.toFixed(4)),
      variableCost: g.variableCost ?? 0,
      creativeBatchesTested: meta.creativeBatchesTested ?? 1,
      targetCpiCeiling: meta.targetCpiCeiling ?? null,
    };
  });

  const payload = { warnings, games };
  if (args.out) {
    mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    writeFileSync(args.out, JSON.stringify(payload, null, 2) + "\n");
  }
  if (args.json || !args.out) console.log(JSON.stringify(payload, null, 2));
  else console.log(`Reconciled ${games.length} game(s) -> ${args.out} (${warnings.length} warning(s))`);
}

main();
