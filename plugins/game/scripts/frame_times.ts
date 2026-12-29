#!/usr/bin/env bun
/**
 * Judge a frame-time capture against a frame-rate budget.
 *
 * Reads a PresentMon CSV, an Unreal CSV Profiler file, any CSV with a
 * millisecond column, JSON ([ms, ...] or {"frames": [ms, ...]}), or one number
 * per line. An average hides stutter, so the verdict uses the 99th percentile
 * and the count of hitches.
 *
 * Usage: bun run frame_times.ts CAPTURE [--fps 60] [--column NAME]
 *          [--process NAME] [--warmup SECONDS] [--json]
 * Exit: 0 inside budget, 1 outside, 2 unreadable input.
 */
import { readFileSync } from "node:fs";

const FRAME_COLUMNS = [
  "MsBetweenPresents",
  "MsBetweenAppStart",
  "FrameTime",
  "frame_ms",
  "frameTime",
  "frametime",
  "ms",
];
const CPU_COLUMNS = ["MsCPUBusy", "CPUBusy", "GameThreadTime", "cpu_ms", "cpuFrameTime"];
const RENDER_COLUMNS = ["RenderThreadTime", "render_ms", "cpuRenderThreadFrameTime"];
const GPU_COLUMNS = ["MsGPUTime", "GPUTime", "gpu_ms", "gpuFrameTime"];
// A vsynced display jitters by a fraction of a millisecond around its interval.
const JITTER = 1.1;

export interface Capture {
  frames: number[];
  cpu: number[];
  render: number[];
  gpu: number[];
  column: string;
}

const quantile = (sorted: number[], q: number): number => {
  const at = (sorted.length - 1) * q;
  const low = Math.floor(at);
  return sorted[low] + (sorted[Math.ceil(at)] - sorted[low]) * (at - low);
};
const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length;
const round = (n: number, d = 2): number => Number(n.toFixed(d));

export function parse(text: string, column?: string, processName?: string): Capture {
  const trimmed = text.trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const data = JSON.parse(trimmed) as unknown;
    const list = Array.isArray(data) ? data : (data as { frames?: unknown[] }).frames;
    if (!Array.isArray(list)) throw new Error('JSON has no "frames" array');
    if (column && typeof list[0] === "object" && list[0] !== null && !(column in list[0])) {
      throw new Error(`no frame-time column "${column}"; columns are: ${Object.keys(list[0]).join(", ")}`);
    }
    const pick = (keys: string[]): number[] =>
      list.map((f) => {
        if (typeof f === "object" && f !== null) {
          const rec = f as Record<string, unknown>;
          const found = keys.find((k) => k in rec);
          return found ? Number(rec[found]) : NaN;
        }
        return NaN;
      });
    return typeof list[0] === "object" && list[0] !== null
      ? {
          frames: pick(column ? [column] : FRAME_COLUMNS),
          cpu: pick(CPU_COLUMNS),
          render: pick(RENDER_COLUMNS),
          gpu: pick(GPU_COLUMNS),
          column: column ?? "json",
        }
      : { frames: list.map(Number), cpu: [], render: [], gpu: [], column: "json" };
  }
  // Unreal ends its CSV with a "[Key],value" metadata row.
  let rows = trimmed
    .split(/\r?\n/)
    .filter((line) => !line.startsWith("["))
    .map((line) => line.split(",").map((c) => c.trim()));
  if (rows.every((r) => r.length === 1 && r[0] !== "" && Number.isFinite(Number(r[0])))) {
    return { frames: rows.map((r) => Number(r[0])), cpu: [], render: [], gpu: [], column: "lines" };
  }
  const header = rows[0];
  const find = (names: string[]): number =>
    header.findIndex((h) => names.some((n) => n.toLowerCase() === h.toLowerCase()));
  const app = find(["Application", "ProcessName"]);
  if (app >= 0) {
    const names = [...new Set(rows.slice(1).map((r) => r[app]))].filter(Boolean);
    if (processName && !names.includes(processName)) {
      throw new Error(`no process "${processName}"; found: ${names.join(", ")}`);
    }
    if (!processName && names.length > 1) {
      throw new Error(`several processes; choose one with --process: ${names.join(", ")}`);
    }
    if (processName) rows = [header, ...rows.filter((r) => r[app] === processName)];
  }
  // Try the names in order of preference, not in order of the file's columns.
  const prefer = (names: string[]): number => names.map((n) => find([n])).find((i) => i >= 0) ?? -1;
  const at = column ? find([column]) : prefer(FRAME_COLUMNS);
  if (at < 0) {
    throw new Error(`no frame-time column${column ? ` "${column}"` : ""}; columns are: ${header.slice(0, 40).join(", ")}`);
  }
  const read = (i: number): number[] =>
    i < 0 ? [] : rows.slice(1).map((r) => (r[i] === "" || r[i] === undefined ? NaN : Number(r[i])));
  return {
    frames: read(at),
    cpu: read(prefer(CPU_COLUMNS)),
    render: read(prefer(RENDER_COLUMNS)),
    gpu: read(prefer(GPU_COLUMNS)),
    column: header[at],
  };
}

export function judge(capture: Capture, { fps = 60, warmup = 0 }: { fps?: number; warmup?: number } = {}) {
  const budget = 1000 / fps;
  const keep: Array<{ ms: number; i: number; t: number }> = [];
  let clock = 0;
  capture.frames.forEach((ms, i) => {
    // Unreal repeats its header at the end; PresentMon writes NA. Skip both.
    if (!Number.isFinite(ms) || ms <= 0) return;
    clock += ms;
    if (clock > warmup * 1000) keep.push({ ms, i, t: clock / 1000 });
  });
  if (keep.length < 30) throw new Error(`only ${keep.length} usable frames; capture at least a few seconds`);
  const sorted = keep.map((f) => f.ms).sort((a, b) => a - b);
  const p50 = quantile(sorted, 0.5);
  const p99 = quantile(sorted, 0.99);
  const slowest = sorted.slice(-Math.max(1, Math.round(sorted.length / 100)));
  // A hitch is a frame the player notices: it misses its slot and is out of line with the rest.
  const hitches = keep.filter((f) => f.ms > 1.6 * budget && f.ms > 1.6 * p50);
  const median = (list: number[]): number | null => {
    const ok = list.filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
    return ok.length ? round(quantile(ok, 0.5)) : null;
  };
  const cpu = median(capture.cpu);
  const render = median(capture.render);
  const gpu = median(capture.gpu);
  const cpuWorst = Math.max(cpu ?? 0, render ?? 0);
  const reasons: string[] = [];
  if (p99 > budget * JITTER) reasons.push(`p99 ${round(p99)} ms is over the ${round(budget)} ms budget`);
  if (hitches.length) reasons.push(`${hitches.length} hitch(es): frames that missed their slot`);
  return {
    pass: reasons.length === 0,
    reasons,
    column: capture.column,
    targetFps: fps,
    budgetMs: round(budget),
    frames: keep.length,
    seconds: round(keep.reduce((a, f) => a + f.ms, 0) / 1000),
    averageFps: round(1000 / mean(sorted), 1),
    p50: round(p50),
    p95: round(quantile(sorted, 0.95)),
    p99: round(p99),
    max: round(sorted.at(-1)!),
    onePercentLowFps: round(1000 / mean(slowest), 1),
    overBudgetPercent: round((100 * sorted.filter((ms) => ms > budget * JITTER).length) / sorted.length),
    cpuMs: cpu,
    renderThreadMs: render,
    gpuMs: gpu,
    boundBy: gpu === null || !cpuWorst ? "unknown" : gpu >= cpuWorst ? "gpu" : "cpu",
    hitches: [...hitches]
      .sort((a, b) => b.ms - a.ms)
      .slice(0, 10)
      .map((f) => ({ frame: f.i, atSeconds: round(f.t), ms: round(f.ms) })),
  };
}

function main(): void {
  const raw = Bun.argv.slice(2);
  if (raw.includes("-h") || raw.includes("--help")) {
    console.log("usage: bun run frame_times.ts CAPTURE [--fps 60] [--column NAME] [--process NAME] [--warmup SECONDS] [--json]");
    process.exit(0);
  }
  const args = raw.flatMap((a) =>
    /^--\w+=/.test(a) ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a],
  );
  const flag = (name: string, fallback?: string): string | undefined => {
    const i = args.indexOf(name);
    return i < 0 ? fallback : args.splice(i, 2)[1];
  };
  const fps = Number(flag("--fps", "60"));
  const warmup = Number(flag("--warmup", "0"));
  const column = flag("--column");
  const processName = flag("--process");
  const json = args.includes("--json");
  const unknown = args.find((a) => a.startsWith("--") && a !== "--json");
  const file = args.find((a) => !a.startsWith("--"));
  if (unknown) console.error(`frame_times: unknown option ${unknown}`);
  if (unknown || !file || !(fps > 0) || !(warmup >= 0)) {
    console.error("usage: bun run frame_times.ts CAPTURE [--fps 60] [--column NAME] [--process NAME] [--warmup SECONDS] [--json]");
    process.exit(2);
  }
  let r;
  try {
    r = judge(parse(readFileSync(file, "utf8"), column, processName), { fps, warmup });
  } catch (e) {
    console.error(`frame_times: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(2);
  }
  if (json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`${r.pass ? "PASS" : "FAIL"}  target ${r.targetFps} fps (${r.budgetMs} ms)  column ${r.column}`);
    for (const why of r.reasons) console.log(`  - ${why}`);
    console.log(`  ${r.frames} frames, ${r.seconds} s, average ${r.averageFps} fps, 1% low ${r.onePercentLowFps} fps`);
    console.log(`  p50 ${r.p50}  p95 ${r.p95}  p99 ${r.p99}  max ${r.max} ms, ${r.overBudgetPercent}% over budget`);
    if (r.boundBy !== "unknown") {
      console.log(`  bound by ${r.boundBy}: cpu ${r.cpuMs}  render thread ${r.renderThreadMs ?? "n/a"}  gpu ${r.gpuMs} ms (medians)`);
    }
    for (const h of r.hitches) console.log(`  hitch ${h.ms} ms at ${h.atSeconds} s (frame ${h.frame})`);
  }
  process.exit(r.pass ? 0 : 1);
}

if (import.meta.main) main();
