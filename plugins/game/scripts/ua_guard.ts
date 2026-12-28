#!/usr/bin/env bun
/**
 * Guardrail checker for paid UA campaign drafts and live Meta/Reels insights.
 *
 * --check-draft validates status=PAUSED, daily budget ceiling (default $10/day),
 *               creative isolation (<= 3 creatives per $10/day ad set), and
 *               attribution wiring (keyword-free iOS CPP / Android UTM).
 * --check-live  flags runaway CPI (> 1.5x target), zero-install bleed (>= 3x
 *               target CPI), and creative fatigue (high frequency + IPM drop).
 *
 * Usage:
 *   bun run ua_guard.ts --check-draft DRAFT.json [--max-daily-usd 10] [--json]
 *   bun run ua_guard.ts --check-live INSIGHTS.json --target-cpi 1.50 [--json]
 *
 * Exit: 0 ok, 1 violations / alerts found, 2 bad input.
 */

import { readFileSync } from "node:fs";

interface AdSetDraft {
  name?: string;
  status?: string;
  dailyBudgetUsd?: number;
  creatives?: unknown[];
  platform?: "ios" | "android";
  cppId?: string;
  utmContent?: string;
}

interface LiveInsight {
  name?: string;
  spend?: number;
  installs?: number;
  impressions?: number;
  frequency?: number;
  ipm?: number;
  peakIpm?: number;
}

function parseArgs(argv: string[]) {
  let mode: "draft" | "live" | null = null;
  let file: string | null = null;
  let maxDailyUsd = 10;
  let targetCpi: number | null = null;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: bun run ua_guard.ts (--check-draft FILE [--max-daily-usd 10] | --check-live FILE --target-cpi USD) [--json]",
      );
      process.exit(0);
    } else if (arg === "--check-draft") {
      mode = "draft";
      file = argv[++i] ?? null;
    } else if (arg === "--check-live") {
      mode = "live";
      file = argv[++i] ?? null;
    } else if (arg === "--max-daily-usd") {
      maxDailyUsd = Number(argv[++i]);
    } else if (arg === "--target-cpi") {
      targetCpi = Number(argv[++i]);
    } else if (arg === "--json") {
      json = true;
    } else {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }
  if (!mode || !file) throw new Error("Provide --check-draft FILE or --check-live FILE");
  if (mode === "live" && (targetCpi === null || !Number.isFinite(targetCpi) || targetCpi <= 0)) {
    throw new Error("--check-live requires --target-cpi > 0");
  }
  return { mode, file, maxDailyUsd, targetCpi: targetCpi ?? 0, json };
}

function checkDraft(data: unknown, maxDailyUsd: number) {
  const rec = data as { adSets?: AdSetDraft[] } & AdSetDraft;
  const sets = Array.isArray(rec?.adSets) ? rec.adSets : [rec];
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const s of sets) {
    const name = s.name ?? "unnamed";
    if (s.status !== "PAUSED") {
      errors.push(`${name}: status must be "PAUSED" on agent drafts (got ${JSON.stringify(s.status)})`);
    }
    const budget = Number(s.dailyBudgetUsd ?? 0);
    if (budget > maxDailyUsd) {
      errors.push(`${name}: dailyBudgetUsd $${budget} exceeds test cap $${maxDailyUsd}`);
    }
    const creativeCount = Array.isArray(s.creatives) ? s.creatives.length : 0;
    if (budget <= 15 && creativeCount > 3) {
      errors.push(`${name}: ${creativeCount} creatives in a $${budget}/day ad set starves learning (max 3 hooks per wave)`);
    }
    if (s.platform === "ios" && !s.cppId) {
      errors.push(`${name}: iOS ad set missing keyword-free cppId for zero-ATT attribution`);
    }
    if (s.platform === "android" && !s.utmContent) {
      warnings.push(`${name}: Android ad set has no utmContent marker noted`);
    }
  }
  return { mode: "draft", pass: errors.length === 0, errors, warnings };
}

function checkLive(data: unknown, targetCpi: number) {
  const rec = data as { adSets?: LiveInsight[] } & LiveInsight;
  const sets = Array.isArray(rec?.adSets) ? rec.adSets : [rec];
  const actions: Array<{ name: string; action: string; reason: string }> = [];
  for (const s of sets) {
    const name = s.name ?? "unnamed";
    const spend = Number(s.spend ?? 0);
    const installs = Number(s.installs ?? 0);
    const impressions = Number(s.impressions ?? 0);
    const frequency = s.frequency != null ? Number(s.frequency) : null;
    const ipm = s.ipm != null ? Number(s.ipm) : impressions > 0 ? (installs / impressions) * 1000 : null;
    const peakIpm = s.peakIpm != null ? Number(s.peakIpm) : null;

    if (installs === 0 && spend >= 3 * targetCpi) {
      actions.push({ name, action: "PAUSE", reason: `spent $${spend.toFixed(2)} (>= 3x target CPI $${targetCpi.toFixed(2)}) with 0 installs` });
    } else if (installs > 0 && impressions >= 1500 && spend / installs > 1.5 * targetCpi) {
      actions.push({
        name,
        action: "PAUSE",
        reason: `CPI $${(spend / installs).toFixed(2)} exceeds 1.5x target $${targetCpi.toFixed(2)} after ${impressions} impressions`,
      });
    } else if (frequency !== null && frequency >= 2.5 && ipm !== null && peakIpm !== null && peakIpm > 0 && ipm <= peakIpm * 0.75) {
      actions.push({
        name,
        action: "ROTATE_CREATIVE",
        reason: `fatigue detected (frequency ${frequency.toFixed(1)}, IPM ${ipm.toFixed(1)} down from ${peakIpm.toFixed(1)})`,
      });
    } else {
      actions.push({ name, action: "OK", reason: "within target thresholds" });
    }
  }
  const hasAlert = actions.some((a) => a.action !== "OK");
  return { mode: "live", pass: !hasAlert, targetCpi, actions };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(args.file, "utf8"));
  } catch (err) {
    console.error(`Failed to read JSON ${args.file}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  const report = args.mode === "draft" ? checkDraft(data, args.maxDailyUsd) : checkLive(data, args.targetCpi);
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else if (args.mode === "draft") {
    const r = report as ReturnType<typeof checkDraft>;
    console.log(`${r.pass ? "PASS" : "FAIL"}: UA draft check`);
    for (const e of r.errors) console.log(`  ERROR: ${e}`);
    for (const w of r.warnings) console.log(`  WARN:  ${w}`);
  } else {
    const r = report as ReturnType<typeof checkLive>;
    console.log(`${r.pass ? "OK" : "ALERTS"}: live UA scan (target CPI $${r.targetCpi.toFixed(2)})`);
    for (const a of r.actions) console.log(`  [${a.action}] ${a.name}: ${a.reason}`);
  }
  process.exit(report.pass ? 0 : 1);
}

main();
