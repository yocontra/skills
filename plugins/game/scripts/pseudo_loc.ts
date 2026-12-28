#!/usr/bin/env bun
/**
 * Generate pseudo-localized JSON or gettext .po string catalogs for visual LQA.
 *
 * Replaces plain Latin characters with accented tall glyphs, pads strings by
 * --expand (default 0.35), wraps entries in [ ... ] boundary brackets to expose
 * clipping and unwrapped hardcoded strings, and optionally wraps with BiDi RTL
 * markers (--rtl). Preserves {icu}, {{mustache}}, %s/%1$d, and HTML/XML tags.
 *
 * Usage:
 *   bun run pseudo_loc.ts INPUT.(json|po) [--out FILE] [--expand 0.35] [--rtl] [--json]
 * Exit: 0 success, 2 bad input.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const CHAR_MAP: Record<string, string> = {
  a: "å", b: "ƀ", c: "ç", d: "ð", e: "é", f: "ƒ", g: "ĝ", h: "ĥ", i: "î", j: "ĵ",
  k: "ķ", l: "ĺ", m: "ɱ", n: "ñ", o: "ö", p: "þ", q: "ǫ", r: "ŕ", s: "š", t: "ţ",
  u: "ü", v: "ṽ", w: "ŵ", x: "ẋ", y: "ý", z: "ž",
  A: "Å", B: "Ɓ", C: "Ç", D: "Ð", E: "É", F: "Ƒ", G: "Ĝ", H: "Ĥ", I: "Î", J: "Ĵ",
  K: "Ķ", L: "Ĺ", M: "Ṁ", N: "Ñ", O: "Ö", P: "Þ", Q: "Ǫ", R: "Ŕ", S: "Š", T: "Ţ",
  U: "Ü", V: "Ṽ", W: "Ŵ", X: "Ẋ", Y: "Ý", Z: "Ž",
};

// Matches tags, {{mustache}}, {icu_var}, or printf placeholders (%s, %1$d, etc.).
const TOKEN_RE = /(\{\{[^{}]*\}\}|\{[a-zA-Z_][\w.]*\}|<[^>]+>|%(?:\d+\$)?[-+0 #]*\d*(?:\.\d+)?[sdifuxXoGeEc%])/g;
const PAD_POOL = "ẍẑåéîöüñš";

interface Stats {
  stringsTransformed: number;
  placeholdersPreserved: number;
  sourceChars: number;
  outputChars: number;
}

function accentize(text: string): string {
  let out = "";
  for (const ch of text) out += CHAR_MAP[ch] ?? ch;
  return out;
}

function pseudoTransform(input: string, expand: number, rtl: boolean, stats: Stats): string {
  if (!input.trim()) return input;
  stats.stringsTransformed++;
  stats.sourceChars += input.length;

  let transformed = "";
  let lastIndex = 0;
  let visibleLen = 0;
  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(input)) !== null) {
    const plain = input.slice(lastIndex, match.index);
    visibleLen += plain.length;
    transformed += accentize(plain);
    transformed += match[0];
    stats.placeholdersPreserved++;
    lastIndex = match.index + match[0].length;
  }
  const tail = input.slice(lastIndex);
  visibleLen += tail.length;
  transformed += accentize(tail);

  const extra = Math.max(0, Math.round(visibleLen * expand));
  let pad = "";
  if (extra > 0) {
    pad = " ";
    for (let i = 0; i < extra - 1; i++) pad += PAD_POOL[i % PAD_POOL.length];
  }
  const core = `[${transformed}${pad}]`;
  const result = rtl ? `\u202E${core}\u202C` : core;
  stats.outputChars += result.length;
  return result;
}

function transformJson(value: unknown, expand: number, rtl: boolean, stats: Stats): unknown {
  if (typeof value === "string") return pseudoTransform(value, expand, rtl, stats);
  if (Array.isArray(value)) return value.map((item) => transformJson(item, expand, rtl, stats));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = transformJson(v, expand, rtl, stats);
    }
    return out;
  }
  return value;
}

function unescapePo(s: string): string {
  return s.replace(/\\(["\\ntr])/g, (_, ch: string) => {
    if (ch === "n") return "\n";
    if (ch === "t") return "\t";
    if (ch === "r") return "\r";
    return ch;
  });
}

function escapePo(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\t/g, "\\t");
}

function transformPo(content: string, expand: number, rtl: boolean, stats: Stats): string {
  const lines = content.split(/\r?\n/);
  const out: string[] = [];
  let inMsgId = false;
  let inMsgStr = false;
  let msgIdParts: string[] = [];
  let msgStrLines: number[] = [];

  const flushBlock = () => {
    const idText = msgIdParts.map(unescapePo).join("");
    if (msgStrLines.length > 0 && idText.length > 0) {
      const pseudo = pseudoTransform(idText, expand, rtl, stats);
      const firstIdx = msgStrLines[0];
      out[firstIdx] = `msgstr "${escapePo(pseudo)}"`;
      for (let i = 1; i < msgStrLines.length; i++) out[msgStrLines[i]] = "";
    }
    inMsgId = false;
    inMsgStr = false;
    msgIdParts = [];
    msgStrLines = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) {
      if (inMsgStr || inMsgId) flushBlock();
      out.push(line);
      continue;
    }
    const idMatch = trimmed.match(/^msgid\s+"(.*)"$/);
    if (idMatch) {
      if (inMsgStr || inMsgId) flushBlock();
      inMsgId = true;
      msgIdParts.push(idMatch[1]);
      out.push(line);
      continue;
    }
    const strMatch = trimmed.match(/^msgstr(?:\[\d+\])?\s+"(.*)"$/);
    if (strMatch) {
      inMsgId = false;
      inMsgStr = true;
      msgStrLines.push(out.length);
      out.push(line);
      continue;
    }
    const contMatch = trimmed.match(/^"(.*)"$/);
    if (contMatch) {
      if (inMsgId) {
        msgIdParts.push(contMatch[1]);
        out.push(line);
      } else if (inMsgStr) {
        msgStrLines.push(out.length);
        out.push(line);
      } else {
        out.push(line);
      }
      continue;
    }
    if (inMsgStr || inMsgId) flushBlock();
    out.push(line);
  }
  if (inMsgStr || inMsgId) flushBlock();
  return out.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}

function parseArgs(argv: string[]) {
  let file: string | null = null;
  let out: string | null = null;
  let expand = 0.35;
  let rtl = false;
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run pseudo_loc.ts INPUT.(json|po) [--out FILE] [--expand 0.35] [--rtl] [--json]");
      process.exit(0);
    } else if (arg === "--out") {
      out = argv[++i] ?? null;
      if (!out) throw new Error("--out requires a file path");
    } else if (arg === "--expand") {
      expand = Number(argv[++i]);
      if (!Number.isFinite(expand) || expand < 0 || expand > 2) {
        throw new Error("--expand must be a number between 0 and 2");
      }
    } else if (arg === "--rtl") {
      rtl = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else if (!file) {
      file = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  if (!file) throw new Error("Expected an input .json or .po catalog path");
  return { file, out, expand, rtl, json };
}

function main(): number {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }
  if (!existsSync(args.file)) {
    console.error(`File not found: ${args.file}`);
    return 2;
  }

  const ext = path.extname(args.file).toLowerCase();
  if (ext !== ".json" && ext !== ".po") {
    console.error(`Unsupported file type "${ext}"; expected .json or .po`);
    return 2;
  }

  const stats: Stats = { stringsTransformed: 0, placeholdersPreserved: 0, sourceChars: 0, outputChars: 0 };
  let outputText: string;
  try {
    const raw = readFileSync(args.file, "utf8");
    outputText =
      ext === ".json"
        ? JSON.stringify(transformJson(JSON.parse(raw), args.expand, args.rtl, stats), null, 2) + "\n"
        : transformPo(raw, args.expand, args.rtl, stats);
  } catch (err) {
    console.error(`Failed to transform ${args.file}: ${err instanceof Error ? err.message : String(err)}`);
    return 2;
  }

  if (args.out) {
    mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    writeFileSync(args.out, outputText, "utf8");
  } else if (!args.json) {
    process.stdout.write(outputText);
    return 0;
  }

  const avgExpansionRatio =
    stats.sourceChars > 0 ? Math.round((stats.outputChars / stats.sourceChars) * 1000) / 1000 : 1;
  const report = {
    input: args.file,
    out: args.out,
    rtl: args.rtl,
    expand: args.expand,
    stringsTransformed: stats.stringsTransformed,
    placeholdersPreserved: stats.placeholdersPreserved,
    avgExpansionRatio,
  };
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else console.log(`OK: transformed ${report.stringsTransformed} strings (${avgExpansionRatio}x) -> ${args.out}`);
  return 0;
}

process.exit(main());
