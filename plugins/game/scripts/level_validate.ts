#!/usr/bin/env bun
/**
 * Validate a data-driven game level pack for schema, reachability, pacing, and fingerprints.
 *
 * Supports grid levels (`grid: string[]`, `#` = wall, `spawn: [x,y]`, `goal: [x,y]`)
 * and graph levels (`nodes: string[]`, `edges: [a,b][]`, `spawn: string`, `goal: string`).
 *
 * Usage: bun run level_validate.ts LEVELS.json [--max-difficulty-jump 3] [--json]
 * Exit:  0 valid, 1 validation errors, 2 bad input.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

interface GridLevel {
  id?: string;
  width?: number;
  height?: number;
  grid?: string[];
  nodes?: string[];
  edges?: Array<[string, string]>;
  spawn?: [number, number] | string;
  goal?: [number, number] | string;
  difficulty?: number;
  assets?: string[];
}

function sha256Level(level: GridLevel): string {
  const hash = createHash("sha256");
  hash.update(JSON.stringify(level));
  return hash.digest("hex").slice(0, 16);
}

function checkGridReachable(grid: string[], spawn: [number, number], goal: [number, number]): boolean {
  const h = grid.length;
  const w = h > 0 ? grid[0].length : 0;
  const inBounds = (x: number, y: number) => y >= 0 && y < h && x >= 0 && x < grid[y].length;
  const walkable = (x: number, y: number) => inBounds(x, y) && grid[y][x] !== "#";
  if (!walkable(spawn[0], spawn[1]) || !walkable(goal[0], goal[1])) return false;

  const seen = new Set<string>([`${spawn[0]},${spawn[1]}`]);
  const queue: Array<[number, number]> = [[spawn[0], spawn[1]]];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    if (x === goal[0] && y === goal[1]) return true;
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      const key = `${nx},${ny}`;
      if (!seen.has(key) && walkable(nx, ny) && ny < h && nx < Math.max(w, grid[ny].length)) {
        seen.add(key);
        queue.push([nx, ny]);
      }
    }
  }
  return false;
}

function checkGraphReachable(nodes: string[], edges: Array<[string, string]>, spawn: string, goal: string): boolean {
  const nodeSet = new Set(nodes);
  if (!nodeSet.has(spawn) || !nodeSet.has(goal)) return false;
  const adj = new Map<string, string[]>();
  for (const n of nodes) adj.set(n, []);
  for (const [a, b] of edges) {
    if (!adj.has(a) || !adj.has(b)) continue;
    adj.get(a)!.push(b);
    adj.get(b)!.push(a);
  }
  const seen = new Set<string>([spawn]);
  const queue = [spawn];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === goal) return true;
    for (const next of adj.get(cur) ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

function parseArgs(argv: string[]): { file: string; json: boolean; maxJump: number } {
  let json = false;
  let maxJump = 3;
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run level_validate.ts LEVELS.json [--max-difficulty-jump 3] [--json]");
      process.exit(0);
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--max-difficulty-jump") {
      maxJump = Number(argv[++i]);
      if (!Number.isFinite(maxJump) || maxJump <= 0) throw new Error("--max-difficulty-jump must be > 0");
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length !== 1) throw new Error("Expected exactly one level pack JSON file");
  return { file: positional[0], json, maxJump };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  let data: { levels?: GridLevel[] };
  try {
    data = JSON.parse(readFileSync(args.file, "utf8")) as { levels?: GridLevel[] };
  } catch (err) {
    console.error(`Failed to read JSON ${args.file}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  if (!Array.isArray(data?.levels) || data.levels.length === 0) {
    console.error("Level pack JSON must contain a non-empty 'levels' array");
    process.exit(2);
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const fingerprints: Record<string, string> = {};
  let prevDiff: number | null = null;
  let prevId = "";

  for (let i = 0; i < data.levels.length; i++) {
    const level = data.levels[i];
    const id = typeof level.id === "string" && level.id.trim() ? level.id.trim() : `index-${i}`;
    if (!level.id || typeof level.id !== "string" || !level.id.trim()) {
      errors.push(`${id}: missing string 'id'`);
    } else if (seenIds.has(id)) {
      errors.push(`${id}: duplicate level id`);
    }
    seenIds.add(id);

    fingerprints[id] = sha256Level(level);

    if (level.difficulty != null) {
      if (typeof level.difficulty !== "number" || level.difficulty < 0 || level.difficulty > 10) {
        errors.push(`${id}: difficulty must be a number in [0, 10]`);
      } else {
        if (prevDiff !== null && level.difficulty - prevDiff > args.maxJump) {
          warnings.push(`${id}: difficulty jumped from ${prevDiff} (${prevId}) to ${level.difficulty} (max jump ${args.maxJump})`);
        }
        prevDiff = level.difficulty;
        prevId = id;
      }
    }

    if (Array.isArray(level.grid)) {
      if (level.grid.length === 0) {
        errors.push(`${id}: empty grid`);
      } else if (!Array.isArray(level.spawn) || !Array.isArray(level.goal)) {
        errors.push(`${id}: grid level requires [x, y] spawn and goal arrays`);
      } else if (!checkGridReachable(level.grid, level.spawn, level.goal)) {
        errors.push(`${id}: goal [${level.goal.join(",")}] is unreachable from spawn [${level.spawn.join(",")}]`);
      }
    } else if (Array.isArray(level.nodes) && Array.isArray(level.edges)) {
      if (typeof level.spawn !== "string" || typeof level.goal !== "string") {
        errors.push(`${id}: graph level requires string spawn and goal node ids`);
      } else if (!checkGraphReachable(level.nodes, level.edges, level.spawn, level.goal)) {
        errors.push(`${id}: goal "${level.goal}" is unreachable from spawn "${level.spawn}"`);
      }
    } else {
      warnings.push(`${id}: no grid or nodes/edges provided; skipped reachability check`);
    }
  }

  const report = { file: args.file, pass: errors.length === 0, levelCount: data.levels.length, fingerprints, errors, warnings };
  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`${report.pass ? "PASS" : "FAIL"}: ${report.levelCount} level(s) in ${args.file}`);
    for (const e of errors) console.log(`  ERROR: ${e}`);
    for (const w of warnings) console.log(`  WARN:  ${w}`);
  }
  process.exit(report.pass ? 0 : 1);
}

main();
