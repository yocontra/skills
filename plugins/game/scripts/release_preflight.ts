#!/usr/bin/env bun
/**
 * Validate release preflight invariants: version parity, prod/dev key safety,
 * debug-flag stripping, iOS PrivacyInfo.xcprivacy required-reason APIs,
 * SKAdNetworkItems count, and optional crash-symbol presence.
 *
 * Usage: bun run release_preflight.ts PREFLIGHT.json [--require-symbols] [--json]
 * Exit:  0 pass, 1 violations found, 2 bad input.
 */

import { existsSync, readFileSync } from "node:fs";

interface PreflightConfig {
  env?: "production" | "staging" | "preview" | "development";
  version?: string;
  storeVersion?: string;
  analyticsVersion?: string;
  billingKeys?: string[];
  adUnitIds?: string[];
  debugFlags?: Record<string, boolean>;
  privacyManifestPath?: string;
  infoPlistPath?: string;
  hasAds?: boolean;
  dsymPath?: string;
  mappingPath?: string;
}

const TEST_AD_ID_RE = /ca-app-pub-3940256099942544/i;
const REQUIRED_PRIVACY_KEYS = [
  "NSPrivacyAccessedAPICategoryUserDefaults",
  "NSPrivacyAccessedAPICategoryFileTimestamp",
  "NSPrivacyAccessedAPICategorySystemBootTime",
  "NSPrivacyAccessedAPICategoryDiskSpace",
];

function parseArgs(argv: string[]): { file: string; requireSymbols: boolean; json: boolean } {
  let file: string | null = null;
  let requireSymbols = false;
  let json = false;
  for (const arg of argv) {
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run release_preflight.ts PREFLIGHT.json [--require-symbols] [--json]");
      process.exit(0);
    } else if (arg === "--require-symbols") requireSymbols = true;
    else if (arg === "--json") json = true;
    else if (arg.startsWith("-")) throw new Error(`Unknown flag: ${arg}`);
    else if (!file) file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (!file) throw new Error("Expected a preflight JSON file path");
  return { file, requireSymbols, json };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  let cfg: PreflightConfig;
  try {
    cfg = JSON.parse(readFileSync(args.file, "utf8")) as PreflightConfig;
  } catch (err) {
    console.error(`Failed to read JSON ${args.file}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const env = cfg.env ?? "production";
  const isRelease = env === "production" || env === "staging" || env === "preview";

  // 1. Version parity across binary, store listing, and analytics.
  if (cfg.version && cfg.storeVersion && cfg.version !== cfg.storeVersion) {
    errors.push(`version mismatch: binary ${cfg.version} !== storeVersion ${cfg.storeVersion}`);
  }
  if (cfg.version && cfg.analyticsVersion && cfg.version !== cfg.analyticsVersion) {
    errors.push(`version mismatch: binary ${cfg.version} !== analyticsVersion ${cfg.analyticsVersion}`);
  }

  // 2. Billing key guards.
  for (const key of cfg.billingKeys ?? []) {
    if (isRelease && key.startsWith("test_")) {
      errors.push(`test billing key "${key.slice(0, 12)}..." forbidden in ${env}`);
    }
    if (!isRelease && key.startsWith("appl_") === false && key.startsWith("goog_") === false) continue;
    if (!isRelease && (key.startsWith("appl_") || key.startsWith("goog_"))) {
      warnings.push(`live billing key detected in ${env}; verify sandbox intent`);
    }
  }

  // 3. Ad unit ID guards.
  for (const unit of cfg.adUnitIds ?? []) {
    if (env === "production" && TEST_AD_ID_RE.test(unit)) {
      errors.push(`Google test ad unit ID "${unit}" forbidden in production`);
    }
    if (env === "development" && !TEST_AD_ID_RE.test(unit) && unit.startsWith("ca-app-pub-")) {
      errors.push(`live ad unit ID "${unit}" forbidden in development build`);
    }
  }

  // 4. Debug & agent-clock flags.
  if (isRelease && cfg.debugFlags) {
    for (const [flag, enabled] of Object.entries(cfg.debugFlags)) {
      if (enabled) errors.push(`debug/QA flag "${flag}" must be false in ${env}`);
    }
  }

  // 5. iOS PrivacyInfo.xcprivacy check.
  if (cfg.privacyManifestPath) {
    if (!existsSync(cfg.privacyManifestPath)) {
      errors.push(`privacy manifest not found: ${cfg.privacyManifestPath}`);
    } else {
      const xml = readFileSync(cfg.privacyManifestPath, "utf8");
      for (const reqKey of REQUIRED_PRIVACY_KEYS) {
        if (!xml.includes(reqKey)) {
          warnings.push(`PrivacyInfo.xcprivacy missing common required-reason category ${reqKey}`);
        }
      }
    }
  }

  // 6. SKAdNetworkItems count check for ad-enabled iOS builds.
  if (cfg.infoPlistPath) {
    if (!existsSync(cfg.infoPlistPath)) {
      errors.push(`Info.plist not found: ${cfg.infoPlistPath}`);
    } else if (cfg.hasAds) {
      const plist = readFileSync(cfg.infoPlistPath, "utf8");
      const matches = plist.match(/<key>SKAdNetworkIdentifier<\/key>/g) ?? [];
      if (matches.length < 10) {
        errors.push(`SKAdNetworkItems has only ${matches.length} ID(s) with hasAds=true; sync full ad-network list (~45-50+)`);
      }
    }
  }

  // 7. Crash symbolication files.
  if (args.requireSymbols) {
    if (!cfg.dsymPath || !existsSync(cfg.dsymPath)) {
      errors.push(`missing iOS dSYM symbols: ${cfg.dsymPath ?? "(unset)"}`);
    }
    if (!cfg.mappingPath || !existsSync(cfg.mappingPath)) {
      errors.push(`missing Android R8 mapping.txt: ${cfg.mappingPath ?? "(unset)"}`);
    }
  }

  const report = { file: args.file, env, pass: errors.length === 0, errors, warnings };
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`${report.pass ? "PASS" : "FAIL"}: preflight (${env})`);
    for (const e of errors) console.log(`  ERROR: ${e}`);
    for (const w of warnings) console.log(`  WARN:  ${w}`);
  }
  process.exit(report.pass ? 0 : 1);
}

main();
