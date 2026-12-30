#!/usr/bin/env bun
/**
 * Audit ASO visual asset packs (zero npm dependencies).
 *
 * Checks PNG/JPEG dimensions, PNG alpha channels (forbidden on iOS light icons,
 * Play feature graphics, and Play phone screenshots), byte-size caps, Play slot
 * counts, and duplicate `md5:` content hashes for Apple Asset Library dedup.
 * Optionally generates 60x60 icon and 600px screenshot contact strips via ffmpeg.
 *
 * Usage:
 *   bun run aso_pack_check.ts --dir ASSETS_DIR
 *     [--icon-sheet OUT.png] [--strip-sheet OUT.png] [--strict] [--json]
 *
 * Exit: 0 pass, 1 errors (or warnings under --strict), 2 bad input.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export type AssetSlot =
  | "ios-icon"
  | "play-icon"
  | "feature-graphic"
  | "iphone-6.9"
  | "ipad-13"
  | "iphone-duo"
  | "play-phone"
  | "play-tablet-7"
  | "play-tablet-10"
  | "event"
  | "unknown";

export interface ImageInfo {
  file: string;
  format: "png" | "jpeg";
  width: number;
  height: number;
  hasAlpha: boolean;
  bytes: number;
  md5: string;
}

interface SlotRule {
  width: number;
  height: number;
  pngOnly?: boolean;
  forbidAlpha?: boolean;
  maxBytes?: number;
  maxCount?: number;
}

export const SLOT_RULES: Record<Exclude<AssetSlot, "unknown">, SlotRule> = {
  "ios-icon": { width: 1024, height: 1024, pngOnly: true, forbidAlpha: true },
  "play-icon": { width: 512, height: 512, pngOnly: true, maxBytes: 1 * 1024 * 1024 },
  "feature-graphic": { width: 1024, height: 500, forbidAlpha: true },
  "iphone-6.9": { width: 1320, height: 2868 },
  "ipad-13": { width: 2064, height: 2752 },
  "iphone-duo": { width: 2007, height: 2853 },
  "play-phone": { width: 1080, height: 1920, pngOnly: true, forbidAlpha: true, maxBytes: 8 * 1024 * 1024, maxCount: 8 },
  "play-tablet-7": { width: 1080, height: 1920 },
  "play-tablet-10": { width: 1440, height: 2560 },
  event: { width: 1920, height: 1080 },
};

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Parse PNG IHDR or JPEG SOF0/SOF2 dimensions, PNG alpha channel, size, and md5 hash. */
export function readImageInfo(filePath: string): ImageInfo {
  const buf = readFileSync(filePath);
  const md5 = createHash("md5").update(buf).digest("hex");

  if (buf.length >= 26 && buf.subarray(0, 8).equals(PNG_SIG)) {
    const chunkType = buf.subarray(12, 16).toString("ascii");
    if (chunkType !== "IHDR") throw new Error(`${filePath}: missing PNG IHDR chunk`);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const colorType = buf[25];
    const hasAlpha = colorType === 4 || colorType === 6;
    return { file: filePath, format: "png", width, height, hasAlpha, bytes: buf.length, md5 };
  }

  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buf[offset + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = buf.readUInt16BE(offset + 5);
        const width = buf.readUInt16BE(offset + 7);
        return { file: filePath, format: "jpeg", width, height, hasAlpha: false, bytes: buf.length, md5 };
      }
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const len = buf.readUInt16BE(offset + 2);
      if (len < 2) break;
      offset += 2 + len;
    }
    throw new Error(`${filePath}: could not locate JPEG SOF dimensions`);
  }

  throw new Error(`${filePath}: unsupported image format (expected PNG or JPEG)`);
}

function classifySlot(relPath: string): AssetSlot {
  const s = relPath.toLowerCase().replace(/\\/g, "/");
  if (/feature[-_]?graphic/.test(s)) return "feature-graphic";
  if (/play[-_]?icon|android[-_]?icon/.test(s)) return "play-icon";
  if (/ios[-_]?icon|icon[-_]?light|app[-_]?icon/.test(s)) return "ios-icon";
  if (/iphone[-_]?duo/.test(s)) return "iphone-duo";
  if (/ipad[-_]?13/.test(s)) return "ipad-13";
  if (/iphone[-_]?6[._-]?9/.test(s)) return "iphone-6.9";
  if (/play[-_]?tablet[-_]?10|tablet[-_]?10/.test(s)) return "play-tablet-10";
  if (/play[-_]?tablet[-_]?7|tablet[-_]?7/.test(s)) return "play-tablet-7";
  if (/play[-_]?phone/.test(s)) return "play-phone";
  if (/(^|\/)event[-_/]|in[-_]?app[-_]?event|promo[-_]?content/.test(s)) return "event";
  return "unknown";
}

function walkImages(rootDir: string, current = rootDir, out: string[] = []): string[] {
  for (const name of readdirSync(current).sort()) {
    if (name.startsWith(".") || name === "node_modules") continue;
    const full = path.join(current, name);
    const st = statSync(full);
    if (st.isDirectory()) walkImages(rootDir, full, out);
    else if (/\.(png|jpe?g)$/i.test(name)) out.push(full);
  }
  return out;
}

export interface PackAuditResult {
  assets: Array<{ relPath: string; slot: AssetSlot; format: "png" | "jpeg"; width: number; height: number; hasAlpha: boolean; bytes: number; md5: string }>;
  duplicates: Array<{ md5: string; files: string[] }>;
  errors: string[];
  warnings: string[];
}

export function auditAssetPack(dir: string): PackAuditResult {
  const manifestPath = path.join(dir, "manifest.json");
  const manifestMap = new Map<string, AssetSlot>();
  if (existsSync(manifestPath)) {
    const raw = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, string>;
    for (const [k, v] of Object.entries(raw)) {
      manifestMap.set(k.replace(/\\/g, "/"), v as AssetSlot);
    }
  }

  const files = walkImages(dir);
  const assets: PackAuditResult["assets"] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const byMd5 = new Map<string, string[]>();
  const slotCounts = new Map<AssetSlot, number>();

  for (const full of files) {
    const relPath = path.relative(dir, full).replace(/\\/g, "/");
    let info: ImageInfo;
    try {
      info = readImageInfo(full);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      continue;
    }
    const slot = manifestMap.get(relPath) ?? classifySlot(relPath);
    const tag = `md5:${info.md5}`;
    assets.push({
      relPath,
      slot,
      format: info.format,
      width: info.width,
      height: info.height,
      hasAlpha: info.hasAlpha,
      bytes: info.bytes,
      md5: tag,
    });
    const list = byMd5.get(tag) ?? [];
    list.push(relPath);
    byMd5.set(tag, list);
    slotCounts.set(slot, (slotCounts.get(slot) ?? 0) + 1);

    if (slot === "unknown") {
      warnings.push(`${relPath}: unrecognized slot (name with slot key or map in manifest.json)`);
      continue;
    }
    const rule = SLOT_RULES[slot];
    if (rule.pngOnly && info.format !== "png") errors.push(`${relPath} (${slot}): must be PNG (got ${info.format})`);
    if (info.width !== rule.width || info.height !== rule.height) {
      errors.push(`${relPath} (${slot}): expected ${rule.width}x${rule.height} (got ${info.width}x${info.height})`);
    }
    if (rule.forbidAlpha && info.hasAlpha) errors.push(`${relPath} (${slot}): must not contain an alpha channel`);
    if (rule.maxBytes && info.bytes > rule.maxBytes) {
      errors.push(`${relPath} (${slot}): ${(info.bytes / 1024 / 1024).toFixed(2)} MB exceeds ${(rule.maxBytes / 1024 / 1024).toFixed(0)} MB cap`);
    }
  }

  for (const [slot, count] of slotCounts) {
    if (slot !== "unknown") {
      const rule = SLOT_RULES[slot];
      if (rule.maxCount && count > rule.maxCount) {
        errors.push(`slot ${slot}: ${count} files exceeds max ${rule.maxCount}`);
      }
    }
  }

  const duplicates: PackAuditResult["duplicates"] = [];
  for (const [md5, list] of byMd5) {
    if (list.length > 1) {
      duplicates.push({ md5, files: list });
      warnings.push(`duplicate ${md5}: ${list.join(", ")} (reuse Asset Library ID instead of re-uploading)`);
    }
  }

  return { assets, duplicates, errors, warnings };
}

function buildStripSheet(files: string[], outPath: string, targetWidth: number, targetHeight: number | null): boolean {
  if (files.length === 0) return false;
  mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  const inputs: string[] = [];
  const filters: string[] = [];
  files.forEach((f, idx) => {
    inputs.push("-i", f);
    const scale = targetHeight ? `${targetWidth}:${targetHeight}` : `${targetWidth}:-1`;
    filters.push(`[${idx}:v]scale=${scale},setsar=1[v${idx}]`);
  });
  const stack =
    files.length === 1 ? `[v0]copy[out]` : `${files.map((_, idx) => `[v${idx}]`).join("")}hstack=inputs=${files.length}[out]`;
  const res = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", [...filters, stack].join(";"), "-map", "[out]", outPath], {
    stdio: "pipe",
  });
  return res.status === 0;
}

function usage(): string {
  return "Usage: bun run aso_pack_check.ts --dir ASSETS_DIR [--icon-sheet OUT.png] [--strip-sheet OUT.png] [--strict] [--json]";
}

function parseArgs(argv: string[]) {
  let dir = "";
  let iconSheet: string | null = null;
  let stripSheet: string | null = null;
  let strict = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") {
      console.log(usage());
      process.exit(0);
    } else if (a === "--dir") dir = argv[++i] ?? "";
    else if (a === "--icon-sheet") iconSheet = argv[++i] ?? null;
    else if (a === "--strip-sheet") stripSheet = argv[++i] ?? null;
    else if (a === "--strict") strict = true;
    else if (a === "--json") json = true;
    else throw new Error(`Unknown flag: ${a}`);
  }
  if (!dir.trim()) throw new Error("--dir ASSETS_DIR is required");
  return { dir: path.resolve(dir), iconSheet, stripSheet, strict, json };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    console.error(usage());
    process.exit(2);
  }
  if (!existsSync(args.dir) || !statSync(args.dir).isDirectory()) {
    console.error(`Directory not found: ${args.dir}`);
    process.exit(2);
  }

  let result: PackAuditResult;
  try {
    result = auditAssetPack(args.dir);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  const sheets: Record<string, string | null> = { iconSheet: null, stripSheet: null };
  if (args.iconSheet) {
    const icons = result.assets.filter((a) => a.slot === "ios-icon" || a.slot === "play-icon").map((a) => path.join(args.dir, a.relPath));
    if (buildStripSheet(icons, args.iconSheet, 60, 60)) sheets.iconSheet = args.iconSheet;
    else result.warnings.push("icon-sheet skipped (no matching icon files or ffmpeg unavailable)");
  }
  if (args.stripSheet) {
    const shots = result.assets
      .filter((a) => ["iphone-6.9", "play-phone", "ipad-13"].includes(a.slot))
      .slice(0, 8)
      .map((a) => path.join(args.dir, a.relPath));
    if (buildStripSheet(shots, args.stripSheet, 600, null)) sheets.stripSheet = args.stripSheet;
    else result.warnings.push("strip-sheet skipped (no matching screenshot files or ffmpeg unavailable)");
  }

  if (args.json) {
    console.log(JSON.stringify({ ...result, sheets }, null, 2));
  } else {
    console.log(`ASO pack check: ${result.assets.length} image(s), ${result.errors.length} error(s), ${result.warnings.length} warning(s)`);
    for (const a of result.assets) console.log(`  [${a.slot}] ${a.relPath} (${a.width}x${a.height}, ${a.format}${a.hasAlpha ? ", alpha" : ""}, ${a.md5})`);
    for (const e of result.errors) console.error(`  ERROR: ${e}`);
    for (const w of result.warnings) console.warn(`  WARN: ${w}`);
  }

  const fail = result.errors.length > 0 || (args.strict && result.warnings.length > 0);
  process.exit(fail ? 1 : 0);
}

if (import.meta.main) main();
