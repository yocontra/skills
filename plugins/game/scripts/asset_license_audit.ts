#!/usr/bin/env bun
/**
 * Audit a game project for common font/OSS licensing and provenance gaps,
 * plus optional web-portal initial payload budget checks.
 *
 * Scans PROJECT_DIR (skipping .git, node_modules, target, dist, build, .wrangler)
 * and warns on:
 *   - Embedded fonts (.ttf/.otf/.woff/.woff2) lacking nearby OFL/LICENSE or an
 *     entry in ASSET_LICENSES.md
 *   - GPL/AGPL copyleft license declarations in package.json or Cargo.toml
 *   - Third-party media assets without an ASSET_LICENSES.md provenance log
 * Optional --web-portal-mb <N> errors if total scanned file bytes exceed N MB.
 *
 * Usage:
 *   bun run asset_license_audit.ts PROJECT_DIR [--web-portal-mb N] [--strict] [--json]
 * Exit: 0 pass, 1 errors (or warnings under --strict), 2 bad input.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const SKIP_DIRS = new Set([".git", "node_modules", "target", "build", "dist", ".wrangler", ".next", "DerivedData"]);
const FONT_EXTS = new Set([".ttf", ".otf", ".woff", ".woff2"]);
const MEDIA_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".wav", ".ogg", ".mp3", ".opus", ".glb", ".gltf", ".fbx", ".mp4"]);
const LICENSE_FILE_RE = /^(?:ofl|license|copying|notice)(?:\.[a-z0-9]+)?$/i;
const COPYLEFT_RE = /\b(?:A?GPL(?:-[123](?:\.\d+)?(?:-only|-or-later)?)?)\b/i;

function walk(root: string, files: string[] = []): string[] {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, files);
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function hasNearbyLicense(fontPath: string, root: string): boolean {
  let dir = path.dirname(fontPath);
  for (let depth = 0; depth < 3; depth++) {
    try {
      for (const entry of readdirSync(dir)) {
        if (LICENSE_FILE_RE.test(entry)) return true;
      }
    } catch {
      break;
    }
    if (dir === root) break;
    dir = path.dirname(dir);
  }
  return false;
}

function parseArgs(argv: string[]) {
  let projectDir: string | null = null;
  let webPortalMb: number | null = null;
  let strict = false;
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run asset_license_audit.ts PROJECT_DIR [--web-portal-mb N] [--strict] [--json]");
      process.exit(0);
    } else if (arg === "--web-portal-mb") {
      webPortalMb = Number(argv[++i]);
      if (!Number.isFinite(webPortalMb) || webPortalMb <= 0) {
        throw new Error("--web-portal-mb must be a positive number");
      }
    } else if (arg === "--strict") {
      strict = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else if (!projectDir) {
      projectDir = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  if (!projectDir) throw new Error("Expected a PROJECT_DIR path");
  return { projectDir, webPortalMb, strict, json };
}

function main(): number {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }

  const root = path.resolve(args.projectDir);
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    console.error(`Directory not found: ${args.projectDir}`);
    return 2;
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const files = walk(root);
  const ledgerPath = path.join(root, "ASSET_LICENSES.md");
  const hasLedger = existsSync(ledgerPath);
  const ledgerText = hasLedger ? readFileSync(ledgerPath, "utf8").toLowerCase() : "";

  let mediaCount = 0;
  let fontCount = 0;
  let totalBytes = 0;
  const unlicensedFonts: string[] = [];
  const copyleftFiles: string[] = [];

  for (const file of files) {
    const rel = path.relative(root, file);
    const base = path.basename(file);
    const ext = path.extname(file).toLowerCase();
    totalBytes += statSync(file).size;

    if (FONT_EXTS.has(ext)) {
      fontCount++;
      const listed = hasLedger && ledgerText.includes(base.toLowerCase());
      if (!listed && !hasNearbyLicense(file, root)) {
        unlicensedFonts.push(rel);
        warnings.push(`font without nearby OFL/LICENSE or ASSET_LICENSES.md entry: ${rel}`);
      }
    } else if (MEDIA_EXTS.has(ext)) {
      mediaCount++;
    }

    if (base === "package.json") {
      try {
        const pkg = JSON.parse(readFileSync(file, "utf8")) as { license?: unknown };
        if (typeof pkg.license === "string" && COPYLEFT_RE.test(pkg.license) && !/\bLGPL/i.test(pkg.license)) {
          copyleftFiles.push(rel);
          warnings.push(`${rel}: copyleft license "${pkg.license}" conflicts with closed App Store/console builds`);
        }
      } catch {
        // Ignore malformed package manifests outside audit scope.
      }
    } else if (base === "Cargo.toml") {
      const text = readFileSync(file, "utf8");
      const m = text.match(/^\s*license\s*=\s*"([^"]+)"/m);
      if (m && COPYLEFT_RE.test(m[1]) && !/\bLGPL/i.test(m[1])) {
        copyleftFiles.push(rel);
        warnings.push(`${rel}: copyleft license "${m[1]}" conflicts with closed App Store/console builds`);
      }
    }
  }

  if (mediaCount > 0 && !hasLedger) {
    warnings.push(`found ${mediaCount} media files but no ASSET_LICENSES.md provenance ledger at project root`);
  }

  const totalMb = Math.round((totalBytes / (1024 * 1024)) * 100) / 100;
  if (args.webPortalMb !== null && totalBytes > args.webPortalMb * 1024 * 1024) {
    errors.push(`total project size ${totalMb.toFixed(2)} MB exceeds --web-portal-mb ${args.webPortalMb} MB`);
  }

  const pass = errors.length === 0 && (!args.strict || warnings.length === 0);
  const report = {
    dir: root,
    pass,
    totalMb,
    mediaCount,
    fontCount,
    hasLedger,
    unlicensedFonts,
    copyleftFiles,
    errors,
    warnings,
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`${pass ? "PASS" : "FAIL"}: ${args.projectDir} (${totalMb.toFixed(2)} MB, ${fontCount} fonts, ${mediaCount} media)`);
    for (const err of errors) console.log(`  ERROR: ${err}`);
    for (const warn of warnings) console.log(`  WARN:  ${warn}`);
  }
  return pass ? 0 : 1;
}

process.exit(main());
