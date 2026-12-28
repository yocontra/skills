#!/usr/bin/env bun
/**
 * Validate App Store Connect and Google Play ASO metadata JSON.
 *
 * Checks Apple character/byte limits (30/30/100/170), comma-space waste,
 * duplicate words across name/subtitle/keywords/primaryCategory, banned or
 * stopword tokens, US 10-locale cross-localization overlap, fr-CA misuse,
 * store locale-code mismatches, untranslated non-English fields (honoring
 * keywordOnly: true), Android limits (30/80/4000/500), Play-banned
 * shortDescription claims, em dashes, and full-description keyword stuffing.
 *
 * Usage: bun run aso_lint.ts (METADATA.json | --dir METADATA_DIR) [--brand NAME] [--json]
 * Exit:  0 no errors, 1 validation errors, 2 bad input.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const US_INDEXED_LOCALES = new Set([
  "en-US", "es-MX", "zh-Hans", "zh-Hant", "ru", "vi", "ko", "ar-SA", "pt-BR", "fr-FR",
]);

// Common non-English articles/prepositions that appear naturally in visible localized titles.
const CROSS_LOCALE_STOPWORDS = new Set([
  "de", "del", "des", "du", "da", "do", "das", "dos",
  "la", "le", "les", "el", "los", "las", "al", "il", "lo", "gli", "le",
  "en", "et", "y", "e", "o", "a", "os", "as", "di", "em", "na", "no",
  "para", "por", "con", "com", "aux", "au", "van", "der", "die", "das", "und",
]);

const HANZI_RE = /[\p{Script=Han}]/u;
const CJK_LOCALES = new Set(["zh-Hans", "zh-Hant"]);

const BAD_IOS_LOCALES: Record<string, string> = {
  "ja-JP": "ja",
  "zh-CN": "zh-Hans",
  "zh-TW": "zh-Hant",
  "ko-KR": "ko",
  "it-IT": "it",
  es: "es-ES or es-MX",
  fr: "fr-FR",
  de: "de-DE",
  ar: "ar-SA",
};

const BAD_ANDROID_LOCALES: Record<string, string> = {
  "zh-Hans": "zh-CN",
  "zh-Hant": "zh-TW",
  "ar-SA": "ar",
  ja: "ja-JP",
  ko: "ko-KR",
  it: "it-IT",
};

const IOS_LIMITS: Record<string, number> = {
  name: 30,
  subtitle: 30,
  keywords: 100,
  promotionalText: 170,
};

const ANDROID_LIMITS: Record<string, number> = {
  title: 30,
  shortDescription: 80,
  fullDescription: 4000,
  releaseNotes: 500,
};

const IOS_BANNED = new Set(["free", "best", "top", "#1", "sale", "discount"]);
const IOS_STOPWORDS = new Set(["the", "and", "for", "of", "with"]);
const IOS_SOFT_WARN = new Set(["app"]);

const PLAY_SHORT_DESC_BANNED_RE = /(?:#1|\bbest\b|\bfree\b|\bplay now\b|\bdownload now\b)/i;

const ANDROID_STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "your", "from", "have", "will", "into", "more",
  "than", "they", "them", "their", "when", "where", "what", "which", "also", "over", "each",
  "some", "only", "very", "just", "can", "are", "but", "not", "you", "all", "one", "out", "our",
  "get", "has", "was", "were", "its",
]);

function tokenize(text: unknown): string[] {
  if (!text || typeof text !== "string") return [];
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}#]+/u)
    .map((t) => t.trim())
    .filter(Boolean);
}

function byteLength(text: string): number {
  return Buffer.byteLength(text, "utf8");
}

function checkEmDashes(prefix: string, meta: Record<string, unknown>, fields: string[], warnings: string[]): void {
  for (const field of fields) {
    const val = meta[field];
    if (typeof val === "string" && val.includes("—")) {
      warnings.push(`${prefix}.${field}: contains em dash ("—"); rewrite cleanly without em dashes`);
    }
  }
}

function lintIos(
  iosData: Record<string, unknown>,
  brandTokensInput: Set<string>,
): { errors: string[]; warnings: string[]; stats: Record<string, unknown> } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const keywordUsage: Record<string, { chars: number; bytes: number }> = {};
  const usTokenOwners = new Map<string, string>();
  const enUs = (iosData["en-US"] && typeof iosData["en-US"] === "object"
    ? iosData["en-US"]
    : null) as Record<string, unknown> | null;

  // Auto-detect brand tokens appearing in en-US name AND >= 3 visible locale names so real titles do not trigger false positives.
  const brandTokens = new Set<string>(brandTokensInput);
  const enUsNameTokens = new Set(tokenize(enUs?.name));
  const nameLocaleCount = new Map<string, number>();
  for (const rawMeta of Object.values(iosData)) {
    if (!rawMeta || typeof rawMeta !== "object") continue;
    const meta = rawMeta as Record<string, unknown>;
    if (meta.keywordOnly === true) continue;
    for (const tok of new Set(tokenize(meta.name))) {
      nameLocaleCount.set(tok, (nameLocaleCount.get(tok) ?? 0) + 1);
    }
  }
  for (const [tok, count] of nameLocaleCount.entries()) {
    if (enUsNameTokens.has(tok) && count >= 3 && tok.length >= 3 && !CROSS_LOCALE_STOPWORDS.has(tok)) {
      brandTokens.add(tok);
    }
  }

  // Sort entries so en-US always runs first and "owns" base English tokens.
  const orderedEntries = Object.entries(iosData).sort(([a], [b]) => {
    if (a === "en-US") return -1;
    if (b === "en-US") return 1;
    return a.localeCompare(b);
  });

  for (const [locale, rawMeta] of orderedEntries) {
    if (!rawMeta || typeof rawMeta !== "object") {
      errors.push(`ios.${locale}: entry must be an object`);
      continue;
    }
    const meta = rawMeta as Record<string, unknown>;
    const keywordOnly = meta.keywordOnly === true;

    if (locale in BAD_IOS_LOCALES) {
      errors.push(`ios.${locale}: App Store Connect rejects "${locale}"; use ${BAD_IOS_LOCALES[locale]}`);
    }

    for (const [field, limit] of Object.entries(IOS_LIMITS)) {
      const value = meta[field];
      if (value == null) continue;
      if (typeof value !== "string") {
        errors.push(`ios.${locale}.${field}: must be a string`);
        continue;
      }
      if (field === "keywords") {
        const chars = value.length;
        const bytes = byteLength(value);
        keywordUsage[locale] = { chars, bytes };
        if (bytes > limit || chars > limit) {
          errors.push(`ios.${locale}.keywords: exceeds limit ${limit} (chars: ${chars}, bytes: ${bytes})`);
        }
      } else if (value.length > limit) {
        errors.push(`ios.${locale}.${field}: length ${value.length} exceeds limit ${limit}`);
      }
    }

    checkEmDashes(`ios.${locale}`, meta, ["name", "subtitle", "promotionalText"], warnings);

    if (enUs && locale !== "en-US" && !keywordOnly) {
      for (const field of ["subtitle", "promotionalText"]) {
        const val = meta[field];
        const base = enUs[field];
        if (typeof val === "string" && typeof base === "string" && val.trim() !== "" && val.trim() === base.trim()) {
          warnings.push(`ios.${locale}.${field}: identical to en-US (untranslated); set keywordOnly: true if intentional`);
        }
      }
    }

    const nameTokens = new Set(tokenize(meta.name));
    const subTokens = new Set(tokenize(meta.subtitle));
    const catTokens = new Set(tokenize(meta.primaryCategory));

    for (const tok of subTokens) {
      if (nameTokens.has(tok) && !CROSS_LOCALE_STOPWORDS.has(tok)) {
        errors.push(`ios.${locale}.subtitle: duplicates word "${tok}" already in name`);
      }
    }

    const kwRaw = typeof meta.keywords === "string" ? meta.keywords : "";
    if (/,\s+/.test(kwRaw)) {
      errors.push(`ios.${locale}.keywords: contains space after comma (", "); remove spaces to save bytes`);
    }

    const kwEntries = kwRaw.split(",").map((s) => s.trim()).filter(Boolean);
    const seenKw = new Set<string>();
    const localeAllTokens = new Set<string>([...nameTokens, ...subTokens]);

    for (const entry of kwEntries) {
      for (const tok of tokenize(entry)) {
        if (IOS_BANNED.has(tok) || IOS_STOPWORDS.has(tok)) {
          errors.push(`ios.${locale}.keywords: contains stopword or banned term "${tok}"`);
        } else if (IOS_SOFT_WARN.has(tok)) {
          warnings.push(`ios.${locale}.keywords: uses "${tok}" (keep only if search data proves phrases like "ghost app" convert)`);
        }
        if (seenKw.has(tok)) {
          errors.push(`ios.${locale}.keywords: duplicate token "${tok}"`);
        }
        seenKw.add(tok);
        if (nameTokens.has(tok)) {
          errors.push(`ios.${locale}.keywords: duplicates word "${tok}" already in name`);
        }
        if (subTokens.has(tok)) {
          errors.push(`ios.${locale}.keywords: duplicates word "${tok}" already in subtitle`);
        }
        if (catTokens.has(tok)) {
          warnings.push(`ios.${locale}.keywords: repeats primaryCategory word "${tok}"`);
        }
        localeAllTokens.add(tok);
      }
    }

    if (locale === "fr-CA") {
      warnings.push("ios.fr-CA: fr-CA does not cross-index in the US storefront; use fr-FR for US indexing");
    }

    if (US_INDEXED_LOCALES.has(locale)) {
      for (const tok of localeAllTokens) {
        if (brandTokens.has(tok) || CROSS_LOCALE_STOPWORDS.has(tok)) continue;
        const prev = usTokenOwners.get(tok);
        if (prev && prev !== locale) {
          // zh-Hans and zh-Hant serve distinct scripts/queries; skip Hanzi-only overlap between them.
          if (HANZI_RE.test(tok) && CJK_LOCALES.has(prev) && CJK_LOCALES.has(locale)) continue;
          errors.push(`ios.${locale}: US cross-localization duplicates "${tok}" already indexed in ${prev}`);
        } else if (!prev) {
          usTokenOwners.set(tok, locale);
        }
      }
    }
  }

  return { errors, warnings, stats: { keywordUsage, brandTokens: Array.from(brandTokens).sort() } };
}

function lintAndroid(androidData: Record<string, unknown>): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const enUs = (androidData["en-US"] && typeof androidData["en-US"] === "object"
    ? androidData["en-US"]
    : null) as Record<string, unknown> | null;

  for (const [locale, rawMeta] of Object.entries(androidData)) {
    if (!rawMeta || typeof rawMeta !== "object") {
      errors.push(`android.${locale}: entry must be an object`);
      continue;
    }
    const meta = rawMeta as Record<string, unknown>;

    if (locale in BAD_ANDROID_LOCALES) {
      errors.push(`android.${locale}: Google Play uses "${BAD_ANDROID_LOCALES[locale]}" instead of "${locale}"`);
    }

    for (const [field, limit] of Object.entries(ANDROID_LIMITS)) {
      const value = meta[field];
      if (value == null) continue;
      if (typeof value !== "string") {
        errors.push(`android.${locale}.${field}: must be a string`);
        continue;
      }
      if (value.length > limit) {
        errors.push(`android.${locale}.${field}: length ${value.length} exceeds limit ${limit}`);
      }
    }

    checkEmDashes(`android.${locale}`, meta, ["title", "shortDescription", "fullDescription", "releaseNotes"], warnings);

    if (typeof meta.shortDescription === "string") {
      const banned = meta.shortDescription.match(PLAY_SHORT_DESC_BANNED_RE);
      if (banned) {
        errors.push(`android.${locale}.shortDescription: Play bans promotional claim/CTA "${banned[0]}"`);
      }
    }

    if (enUs && locale !== "en-US") {
      const val = meta.shortDescription;
      const base = enUs.shortDescription;
      if (typeof val === "string" && typeof base === "string" && val.trim() !== "" && val.trim() === base.trim()) {
        warnings.push(`android.${locale}.shortDescription: identical to en-US (untranslated)`);
      }
    }

    if (typeof meta.fullDescription === "string") {
      const tokens = tokenize(meta.fullDescription);
      if (tokens.length >= 50) {
        const counts = new Map<string, number>();
        for (const tok of tokens) {
          if (tok.length < 3 || ANDROID_STOPWORDS.has(tok)) continue;
          counts.set(tok, (counts.get(tok) ?? 0) + 1);
        }
        for (const [tok, count] of counts.entries()) {
          const ratio = count / tokens.length;
          if (ratio > 0.05) {
            warnings.push(
              `android.${locale}.fullDescription: possible keyword stuffing for "${tok}" (${(ratio * 100).toFixed(1)}% of words)`,
            );
          }
        }
      }
    }
  }

  return { errors, warnings };
}

function loadMetadataDir(dirPath: string): { ios: Record<string, unknown>; android: Record<string, unknown> } {
  const ios: Record<string, unknown> = {};
  const android: Record<string, unknown> = {};
  const readOpt = (p: string): string | undefined => (existsSync(p) ? readFileSync(p, "utf8").trim() : undefined);
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const locDir = path.join(dirPath, entry.name);
    if (!statSync(locDir).isDirectory()) continue;
    const loc = entry.name;
    const name = readOpt(path.join(locDir, "name.txt"));
    const subtitle = readOpt(path.join(locDir, "subtitle.txt"));
    const keywords = readOpt(path.join(locDir, "keywords.txt"));
    const promotionalText = readOpt(path.join(locDir, "promotional_text.txt"));
    const description = readOpt(path.join(locDir, "description.txt"));
    const hasOnlyKeywordFiles =
      (name !== undefined || subtitle !== undefined || keywords !== undefined) &&
      description === undefined &&
      promotionalText === undefined &&
      readOpt(path.join(locDir, "release_notes.txt")) === undefined;
    if (name !== undefined || subtitle !== undefined || keywords !== undefined || promotionalText !== undefined) {
      ios[loc] = {
        ...(name !== undefined ? { name } : {}),
        ...(subtitle !== undefined ? { subtitle } : {}),
        ...(keywords !== undefined ? { keywords } : {}),
        ...(promotionalText !== undefined ? { promotionalText } : {}),
        ...(hasOnlyKeywordFiles && loc !== "en-US" ? { keywordOnly: true } : {}),
      };
    }
    const playTitle = readOpt(path.join(locDir, "play_title.txt"));
    const shortDescription = readOpt(path.join(locDir, "play_short_description.txt"));
    const fullDescription = readOpt(path.join(locDir, "play_full_description.txt")) ?? description;
    const releaseNotes = readOpt(path.join(locDir, "play_release_notes.txt"));
    if (playTitle !== undefined || shortDescription !== undefined || releaseNotes !== undefined) {
      const playLoc =
        loc === "ja" ? "ja-JP" :
        loc === "ko" ? "ko-KR" :
        loc === "it" ? "it-IT" :
        loc === "zh-Hans" ? "zh-CN" :
        loc === "zh-Hant" ? "zh-TW" :
        loc === "ar-SA" ? "ar" :
        loc === "es-MX" ? "es-419" : loc;
      android[playLoc] = {
        ...(playTitle !== undefined ? { title: playTitle } : {}),
        ...(shortDescription !== undefined ? { shortDescription } : {}),
        ...(fullDescription !== undefined ? { fullDescription } : {}),
        ...(releaseNotes !== undefined ? { releaseNotes } : {}),
      };
    }
  }
  return { ios, android };
}

function parseArgs(argv: string[]): { file: string | null; dir: string | null; brand: string[]; json: boolean } {
  let json = false;
  let dir: string | null = null;
  const brand: string[] = [];
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") json = true;
    else if (arg === "--dir") dir = argv[++i] ?? null;
    else if (arg === "--brand") {
      const val = argv[++i];
      if (!val) throw new Error("--brand requires a brand name");
      brand.push(...tokenize(val));
    } else if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: bun run aso_lint.ts (METADATA.json | --dir METADATA_DIR) [--brand NAME] [--json]\n" +
        'JSON schema: { "brandTokens"?: string[], "ios"?: { [locale]: { name?, subtitle?, keywords?, promotionalText?, primaryCategory?, keywordOnly? } }, "android"?: { [locale]: { title?, shortDescription?, fullDescription?, releaseNotes? } } }',
      );
      process.exit(0);
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (dir && positional.length > 0) throw new Error("Pass either METADATA.json or --dir METADATA_DIR, not both");
  if (!dir && positional.length !== 1) throw new Error("Expected exactly one metadata JSON file path or --dir METADATA_DIR");
  return { file: positional[0] ?? null, dir, brand, json };
}

function main(): void {
  let parsed;
  try {
    parsed = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  let data: { brandTokens?: string[]; ios?: Record<string, unknown>; android?: Record<string, unknown> };
  const label = parsed.dir ?? parsed.file!;
  try {
    data = parsed.dir
      ? loadMetadataDir(parsed.dir)
      : (JSON.parse(readFileSync(parsed.file!, "utf8")) as typeof data);
  } catch (err) {
    console.error(`Failed to read ${label}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  if (!data || typeof data !== "object" || (!data.ios && !data.android) || (Object.keys(data.ios ?? {}).length === 0 && Object.keys(data.android ?? {}).length === 0)) {
    console.error("Metadata must contain non-empty 'ios' and/or 'android' entries");
    process.exit(2);
  }

  const brandTokens = new Set<string>(parsed.brand);
  if (Array.isArray(data.brandTokens)) {
    for (const b of data.brandTokens) {
      for (const tok of tokenize(b)) brandTokens.add(tok);
    }
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  let iosStats: Record<string, unknown> | undefined;
  if (data.ios && Object.keys(data.ios).length > 0) {
    const res = lintIos(data.ios, brandTokens);
    errors.push(...res.errors);
    warnings.push(...res.warnings);
    iosStats = res.stats;
  }
  if (data.android && Object.keys(data.android).length > 0) {
    const res = lintAndroid(data.android);
    errors.push(...res.errors);
    warnings.push(...res.warnings);
  }

  const report = { file: label, pass: errors.length === 0, ...(iosStats ? { iosStats } : {}), errors, warnings };
  if (parsed.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`${report.pass ? "PASS" : "FAIL"}: ${label}`);
    for (const err of errors) console.log(`  ERROR: ${err}`);
    for (const warn of warnings) console.log(`  WARN:  ${warn}`);
  }
  process.exit(report.pass ? 0 : 1);
}

main();
