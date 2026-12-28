#!/usr/bin/env bun
/**
 * Audit a build directory or archive (.ipa/.aab/.zip) against the mobile size budget.
 *
 * Counts the installed package plus optional first-run downloads from a manifest,
 * lists the top 15 largest files, and flags uncompressed assets or stray debug files.
 *
 * Usage:
 *   bun run bundle_budget.ts BUILD_PATH [--max-mb 800] [--downloads-manifest FILE] [--json]
 *
 * Exit: 0 inside budget, 1 over budget or errors, 2 bad input.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

interface Entry {
  path: string;
  bytes: number;
}

const UNCOMPRESSED_EXTS = new Set([".wav", ".bmp", ".tiff", ".tif", ".psd"]);
const DEBUG_EXTS = new Set([".map", ".pdb"]);

function walkDir(root: string, dir = root): Entry[] {
  const out: Entry[] = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkDir(root, full));
    else if (ent.isFile()) out.push({ path: path.relative(root, full), bytes: statSync(full).size });
  }
  return out;
}

function readZipEntries(archive: string): Entry[] {
  const proc = Bun.spawnSync(["unzip", "-l", archive], { stdout: "pipe", stderr: "pipe" });
  if (proc.exitCode !== 0) {
    throw new Error(`Failed to list archive ${archive}: ${proc.stderr.toString().trim() || "unzip failed"}`);
  }
  const entries: Entry[] = [];
  for (const line of proc.stdout.toString().split(/\r?\n/)) {
    const m = /^\s*(\d+)\s+\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}\s+(.+)$/.exec(line);
    if (m && !m[2].endsWith("/")) entries.push({ path: m[2], bytes: Number(m[1]) });
  }
  return entries;
}

function parseDownloadsManifest(file: string): number {
  const data = JSON.parse(readFileSync(file, "utf8")) as unknown;
  if (Array.isArray(data)) {
    return data.reduce((sum, item) => sum + Number((item as { bytes?: number }).bytes ?? 0), 0);
  }
  if (data && typeof data === "object") {
    const rec = data as { totalBytes?: number; files?: Array<{ bytes?: number }> };
    if (typeof rec.totalBytes === "number") return rec.totalBytes;
    if (Array.isArray(rec.files)) return rec.files.reduce((sum, f) => sum + Number(f.bytes ?? 0), 0);
  }
  throw new Error("Downloads manifest must contain totalBytes, files[].bytes, or an array of { bytes }");
}

function parseArgs(argv: string[]): { target: string; maxMb: number; manifest: string | null; json: boolean } {
  let target: string | null = null;
  let maxMb = 800;
  let manifest: string | null = null;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run bundle_budget.ts BUILD_PATH [--max-mb 800] [--downloads-manifest FILE] [--json]");
      process.exit(0);
    } else if (arg === "--max-mb") {
      maxMb = Number(argv[++i]);
      if (!Number.isFinite(maxMb) || maxMb <= 0) throw new Error("--max-mb must be > 0");
    } else if (arg === "--downloads-manifest") {
      manifest = argv[++i] ?? null;
    } else if (arg === "--json") {
      json = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else if (!target) {
      target = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  if (!target) throw new Error("Expected a build directory or archive path");
  return { target, maxMb, manifest, json };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }
  if (!existsSync(args.target)) {
    console.error(`Path not found: ${args.target}`);
    process.exit(2);
  }

  let entries: Entry[];
  let downloadBytes = 0;
  try {
    const st = statSync(args.target);
    if (st.isDirectory()) entries = walkDir(args.target);
    else if (/\.(ipa|aab|apk|zip)$/i.test(args.target)) entries = readZipEntries(args.target);
    else entries = [{ path: path.basename(args.target), bytes: st.size }];
    if (args.manifest) downloadBytes = parseDownloadsManifest(args.manifest);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  const packageBytes = entries.reduce((sum, e) => sum + e.bytes, 0);
  const totalBytes = packageBytes + downloadBytes;
  const totalMb = totalBytes / (1024 * 1024);
  const errors: string[] = [];
  const warnings: string[] = [];

  if (totalMb > args.maxMb) {
    errors.push(`total size ${totalMb.toFixed(2)} MB exceeds ${args.maxMb} MB budget`);
  }

  for (const e of entries) {
    const ext = path.extname(e.path).toLowerCase();
    if (UNCOMPRESSED_EXTS.has(ext) && e.bytes > 512 * 1024) {
      warnings.push(`uncompressed asset ${e.path} (${(e.bytes / (1024 * 1024)).toFixed(2)} MB)`);
    }
    if (DEBUG_EXTS.has(ext) || /(^|\/)[^/]+\.dSYM(\/|$)/.test(e.path)) {
      warnings.push(`stray debug/symbol artifact ${e.path}`);
    }
  }

  const topFiles = [...entries]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 15)
    .map((e) => ({ path: e.path, mb: Number((e.bytes / (1024 * 1024)).toFixed(3)) }));

  const report = {
    target: args.target,
    pass: errors.length === 0,
    maxMb: args.maxMb,
    packageMb: Number((packageBytes / (1024 * 1024)).toFixed(3)),
    firstRunDownloadsMb: Number((downloadBytes / (1024 * 1024)).toFixed(3)),
    totalMb: Number(totalMb.toFixed(3)),
    fileCount: entries.length,
    topFiles,
    errors,
    warnings,
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`${report.pass ? "PASS" : "FAIL"}: ${report.totalMb} MB / ${report.maxMb} MB (${report.fileCount} files)`);
    for (const e of errors) console.log(`  ERROR: ${e}`);
    for (const w of warnings) console.log(`  WARN:  ${w}`);
  }
  process.exit(report.pass ? 0 : 1);
}

main();
