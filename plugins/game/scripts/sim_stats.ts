#!/usr/bin/env bun
/**
 * Summarize automated bot simulation runs from JSONL telemetry.
 *
 * Reports per-bot crash rate, win rate, p50/p95 duration and turns, dominant
 * action share, and maximum reward drought, with optional regression gates.
 *
 * Usage:
 *   bun run sim_stats.ts RUNS.jsonl [--max-crash 0] [--min-careful-win 0.8]
 *                                   [--max-dominant-share 0.85] [--json]
 *
 * Exit: 0 pass, 1 gate failure, 2 bad input.
 */

import { readFileSync } from "node:fs";

interface RunRecord {
  bot?: string;
  win?: boolean;
  crash?: boolean;
  durationSec?: number;
  turns?: number;
  dominantActionShare?: number;
  maxRewardDroughtSec?: number;
}

function quantile(values: number[], q: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = (sorted.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return Number((sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)).toFixed(2));
}

function avg(values: number[]): number | null {
  if (values.length === 0) return null;
  return Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(4));
}

function parseArgs(argv: string[]) {
  let file: string | null = null;
  let json = false;
  let maxCrash: number | null = null;
  let minCarefulWin: number | null = null;
  let maxDominantShare: number | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: bun run sim_stats.ts RUNS.jsonl [--max-crash 0] [--min-careful-win 0.8] [--max-dominant-share 0.85] [--json]",
      );
      process.exit(0);
    } else if (arg === "--json") json = true;
    else if (arg === "--max-crash") maxCrash = Number(argv[++i]);
    else if (arg === "--min-careful-win") minCarefulWin = Number(argv[++i]);
    else if (arg === "--max-dominant-share") maxDominantShare = Number(argv[++i]);
    else if (arg.startsWith("-")) throw new Error(`Unknown flag: ${arg}`);
    else if (!file) file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (!file) throw new Error("Expected a JSONL file path");
  return { file, json, maxCrash, minCarefulWin, maxDominantShare };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  let rows: RunRecord[];
  try {
    const lines = readFileSync(args.file, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    rows = lines.map((line) => JSON.parse(line) as RunRecord);
  } catch (err) {
    console.error(`Failed to parse JSONL ${args.file}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }
  if (rows.length === 0) {
    console.error("JSONL contains no run records");
    process.exit(2);
  }

  const groups = new Map<string, RunRecord[]>();
  for (const r of rows) {
    const bot = typeof r.bot === "string" && r.bot.trim() ? r.bot.trim() : "default";
    if (!groups.has(bot)) groups.set(bot, []);
    groups.get(bot)!.push(r);
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const bots: Record<string, unknown> = {};

  for (const [bot, list] of groups.entries()) {
    const crashes = list.filter((r) => r.crash === true).length;
    const wins = list.filter((r) => r.win === true).length;
    const crashRate = Number((crashes / list.length).toFixed(4));
    const winRate = Number((wins / list.length).toFixed(4));
    const durations = list.map((r) => r.durationSec).filter((n): n is number => typeof n === "number");
    const turns = list.map((r) => r.turns).filter((n): n is number => typeof n === "number");
    const domShares = list.map((r) => r.dominantActionShare).filter((n): n is number => typeof n === "number");
    const droughts = list.map((r) => r.maxRewardDroughtSec).filter((n): n is number => typeof n === "number");
    const avgDominant = avg(domShares);
    const maxDrought = droughts.length ? Math.max(...droughts) : null;

    bots[bot] = {
      runs: list.length,
      crashRate,
      winRate,
      durationP50: quantile(durations, 0.5),
      durationP95: quantile(durations, 0.95),
      turnsP50: quantile(turns, 0.5),
      turnsP95: quantile(turns, 0.95),
      avgDominantActionShare: avgDominant,
      maxRewardDroughtSec: maxDrought,
    };

    if (args.maxCrash !== null && crashRate > args.maxCrash) {
      errors.push(`${bot}: crash rate ${(crashRate * 100).toFixed(2)}% exceeds max ${(args.maxCrash * 100).toFixed(2)}%`);
    }
    if (bot === "careful" && args.minCarefulWin !== null && winRate < args.minCarefulWin) {
      errors.push(`careful: win rate ${(winRate * 100).toFixed(1)}% below min ${(args.minCarefulWin * 100).toFixed(1)}%`);
    }
    if (avgDominant !== null) {
      if (args.maxDominantShare !== null && avgDominant > args.maxDominantShare) {
        errors.push(`${bot}: dominant action share ${(avgDominant * 100).toFixed(1)}% exceeds max ${(args.maxDominantShare * 100).toFixed(1)}%`);
      } else if (avgDominant > 0.8) {
        warnings.push(`${bot}: dominant action share ${(avgDominant * 100).toFixed(1)}% suggests one-best-answer play`);
      }
    }
  }

  const report = { file: args.file, pass: errors.length === 0, totalRuns: rows.length, bots, errors, warnings };
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`${report.pass ? "PASS" : "FAIL"}: ${report.totalRuns} bot run(s) across ${groups.size} persona(s)`);
    for (const e of errors) console.log(`  ERROR: ${e}`);
    for (const w of warnings) console.log(`  WARN:  ${w}`);
  }
  process.exit(report.pass ? 0 : 1);
}

main();
