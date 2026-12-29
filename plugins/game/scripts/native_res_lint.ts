#!/usr/bin/env bun
/**
 * Find settings and code that render a game below native resolution.
 *
 * Covers web (three.js, React Three Fiber, Babylon, PixiJS, PlayCanvas, Unity
 * web templates), Unreal, Unity, and Godot. It reads text only, so it cannot see
 * a value that a menu or a device profile sets at run time: measure the running
 * build too.
 *
 * A line that carries "native-res-ok: pixel art" is skipped and listed. Deliberate
 * pixel art is the only accepted reason.
 *
 * Usage: bun run native_res_lint.ts [PROJECT_DIR] [--json]
 * Exit: 0 clean, 1 findings, 2 bad input.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const SKIP = new Set([
  "node_modules", ".git", "dist", "build", "Library", "Temp", "Obj", "obj", "Intermediate", "Binaries",
  "DerivedDataCache", "Saved", ".next", ".vite", ".godot", "PackageCache", "vendor",
]);
const WEB = /\.(?:[cm]?[jt]sx?|html|vue|svelte)$/;
const INI = /\.ini$/;
const CPP = /\.(?:cpp|h|hpp|inl)$/;
const CS = /\.cs$/;
const ASSET = /\.asset$/;
const GODOT = /(?:project\.godot|\.gd|\.cs|\.tscn)$/;
const SCALE_OK = (s: string) => Number(s) >= 1;
const PERCENT_OK = (s: string) => Number(s) >= 100;

type Rule = [RegExp, RegExp, ((s: string) => boolean) | null, string];

// Each rule: which files, a pattern, an optional test that clears a match by its
// first group, and what to do instead.
const RULES: Rule[] = [
  [WEB, /(?:Math\.min|clamp)\([^;\n)]*devicePixelRatio/i, null,
    "clamps devicePixelRatio; pass it through unchanged"],
  [WEB, /devicePixelRatio\s*(?:\*\s*0?\.\d|\/\s*(?:[2-9]|1\.\d))/, null, "scales devicePixelRatio down"],
  [WEB, /\bsetPixelRatio\(\s*(\d*\.?\d+)\s*\)/, null, "fixes the pixel ratio to a constant; use devicePixelRatio"],
  [WEB, /\bdpr=\{\s*(?:\[[^\]]*\]|\d*\.?\d+)\s*\}/, null, "fixes or clamps dpr on the R3F Canvas; use dpr={devicePixelRatio}"],
  [WEB, /\bsetPixelRatio\(\s*(?:Math\.min|\w*\.?clamp)\(/i, null, "clamps the pixel ratio; use devicePixelRatio"],
  [WEB, /devicePixelRatio\s*>=?\s*[\d.]+\s*\?/, null, "clamps devicePixelRatio; pass it through unchanged"],
  [WEB, /<AdaptiveDpr\b|\bsetDpr\(/, null, "changes dpr at run time to buy frame rate"],
  [WEB, /\bsetHardwareScalingLevel\(\s*(\d*\.?\d+)\s*\)/, null,
    "fixes the Babylon scaling level; use 1 / devicePixelRatio"],
  [WEB, /\bmaxPixelRatio\s*[:=]\s*(?:\d|Math\.min)/, null, "caps the PlayCanvas pixel ratio; use devicePixelRatio"],
  [WEB, /^(?!\s*\/\/).*\bconfig\.devicePixelRatio\s*=\s*\d/, null, "fixes the pixel ratio in the Unity web template"],
  [INI, /^\s*[+]?(?:r\.ScreenPercentage(?:\.Default)?|r\.SecondaryScreenPercentage\.GameViewport|sg\.ResolutionQuality)\s*=\s*([\d.]+)/i,
    PERCENT_OK, "sets a screen percentage below 100"],
  [INI, /^\s*[+]?(?:CVars=)?r\.DynamicRes\.OperationMode\s*=\s*[12]/i, null, "turns dynamic resolution on; set 0"],
  [INI, /^\s*[+]?r\.ScreenPercentage\.Default\.(?:Desktop|Mobile)\.Mode\s*=\s*[12]/i, null,
    "lets the engine choose a screen percentage by display size or power state; set 0 and 100"],
  [INI, /^\s*[+]?CVars=(?:r\.ScreenPercentage|r\.SecondaryScreenPercentage\.GameViewport)=([\d.]+)/i, PERCENT_OK,
    "a device profile sets a screen percentage below 100"],
  [INI, /^\s*[+]?(?:CVars=)?r\.MobileContentScaleFactor\s*=\s*(?!0(?:\.0*)?\s*$)[\d.]+/i, null,
    "fixes the mobile content scale; 0 means native"],
  [INI, /^\s*bAllowHighDPIInGameMode\s*=\s*False/i, null, "turns High DPI off; the OS then scales the image up"],
  [CPP, /\bSetDynamicResolutionEnabled\(\s*true/, null, "turns dynamic resolution on"],
  [CPP, /\bSetResolutionScaleValue(?:Ex)?\(\s*([\d.]+)f?\s*\)/, PERCENT_OK, "sets the resolution scale below 100"],
  [CPP, /\bSetResolutionScaleNormalized\(\s*([\d.]+)f?\s*\)/, SCALE_OK, "sets the resolution scale below 1"],
  [CPP, /r\.(?:Secondary)?ScreenPercentage(?:\.GameViewport)?[ "=,TEXT()]+([\d.]+)/, PERCENT_OK, "sets a screen percentage below 100"],
  [ASSET, /^\s*m_RenderScale:\s*([\d.]+)/, SCALE_OK, "URP Render Scale is below 1"],
  [ASSET, /^\s*resolutionScalingFixedDPIFactor:\s*([\d.]+)/, SCALE_OK, "the Fixed DPI factor is below 1"],
  [ASSET, /^\s*resolutionScalingMode:\s*[1-9]/, null, "Resolution Scaling Mode is on in Player settings; set Disabled"],
  [ASSET, /^\s*macRetinaSupport:\s*0/, null, "Mac Retina Support is off"],
  [CS, /\brenderScale\s*=\s*([\d.]+)f?/, SCALE_OK, "sets the render scale below 1"],
  [CS, /\bScalableBufferManager\.ResizeBuffers\(/, null, "resizes the frame buffers at run time"],
  [CS, /\ballowDynamicResolution\s*=\s*true/, null, "turns dynamic resolution on for a camera"],
  [CS, /\bresolutionScalingFixedDPIFactor\s*=\s*([\d.]+)f?/, SCALE_OK, "sets the Fixed DPI factor below 1"],
  [CS, /\bScreen\.SetResolution\(\s*\d+\s*,\s*\d+/, null, "sets a fixed resolution; use the display size"],
  [CS, /\bScreen\.SetResolution\([^;]*(?:\/\s*[2-9]|\*\s*0?\.\d)/, null, "sets a fraction of the screen resolution"],
  [GODOT, /scaling_3d[/_]scale\s*=\s*([\d.]+)/, SCALE_OK, "the 3D scale is below 1"],
  [GODOT, /window\/dpi\/allow_hidpi\s*=\s*false/, null, "turns HiDPI off"],
];

// Things that are wrong because a line is missing.
const RENDERER = /new\s+(?:THREE\.)?(?:WebGLRenderer|WebGPURenderer)\s*\(/;
const RENDERER_SET = /setPixelRatio\(|\bdevicePixelContentBoxSize\b/;
// A tag that ends, or spreads nothing, before any dpr. Skips "=>" inside props.
const BARE_CANVAS = /<Canvas\b(?:(?!\bdpr=|\{\.\.\.)(?:=>|[^>]))*>/;

/** What git tracks or would track, so ignored build output stays out. */
function gitFiles(root: string): string[] | null {
  try {
    const list = execFileSync("git", ["-C", root, "ls-files", "-coz", "--exclude-standard"], {
      encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"],
    });
    return list.split("\0").filter(Boolean).map((f) => path.join(root, f));
  } catch {
    return null;
  }
}

const wanted = (file: string): boolean =>
  [WEB, INI, CPP, CS, ASSET, GODOT].some((re) => re.test(file)) && existsSync(file) && statSync(file).size < 2_000_000;

/** Unreal keeps the settings a player saved in Saved/Config, which git ignores. */
function* savedSettings(root: string, files: string[]): Generator<string> {
  const projects = new Set([root, ...files.filter((f) => f.endsWith(".uproject")).map((f) => path.dirname(f))]);
  for (const dir of projects) {
    const config = path.join(dir, "Saved", "Config");
    if (existsSync(config)) yield* walk(config);
  }
}

function* projectFiles(root: string): Generator<string> {
  const tracked = gitFiles(root);
  yield* savedSettings(root, tracked ?? []);
  if (!tracked?.length) return yield* walk(root);
  for (const file of tracked) {
    const parts = path.relative(root, file).split(path.sep);
    if (!parts.some((part) => SKIP.has(part)) && wanted(file)) yield file;
  }
}

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) yield* walk(full);
    } else if (wanted(full)) yield full;
  }
}

const COMMENT = /^\s*(?:\/\/|\*|;)/;
const HASH_COMMENT = /^\s*(?:\/\/|\*|;|#)/;
/** "#" opens a comment in ini and Godot files, and a private field in JavaScript. */
const commentIn = (file: string): RegExp => (WEB.test(file) || CPP.test(file) || CS.test(file) ? COMMENT : HASH_COMMENT);

/** A clamp of a variable that was read from devicePixelRatio earlier in the file. */
function clampsAlias(text: string): RegExp | null {
  const names = [...text.matchAll(/\b(\w+)\s*=\s*(?:window\.|globalThis\.|self\.)?devicePixelRatio\b/g)].map((m) => m[1]);
  if (!names.length) return null;
  const any = `\\b(?:${names.join("|")})\\b`;
  return new RegExp(`(?:Math\\.min|clamp)\\([^;\\n)]*${any}|${any}\\s*>=?\\s*[\\d.]+\\s*(?:\\?|\\)\\s*\\{?\\s*${any}\\s*=)`, "i");
}

export interface Finding {
  file: string;
  line: number;
  why: string;
  text: string;
}

export function lint(root: string): { files: number; findings: Finding[]; allowed: Finding[] } {
  const findings: Finding[] = [];
  const allowed: Finding[] = [];
  const web: Array<[string, string]> = [];
  let files = 0;
  for (const file of projectFiles(root)) {
    files++;
    const text = readFileSync(file, "utf8");
    const rel = path.relative(root, file);
    const comment = commentIn(file);
    if (WEB.test(file)) web.push([rel, text.split("\n").map((l) => (comment.test(l) ? "" : l)).join("\n")]);
    const alias = WEB.test(file) ? clampsAlias(text) : null;
    const rules: Rule[] = alias ? [...RULES, [WEB, alias, null, "clamps devicePixelRatio; pass it through unchanged"]] : RULES;
    // One minified line would match everything and mean nothing.
    const lines = text.split(/\r?\n/).map((l) => (l.length > 2000 ? "" : l));
    lines.forEach((line, i) => {
      if (comment.test(line)) return;
      for (const [filesRe, re, clears, why] of rules) {
        if (!filesRe.test(file)) continue;
        const m = line.match(re);
        if (!m || (clears && m[1] !== undefined && clears(m[1]))) continue;
        const item: Finding = { file: rel, line: i + 1, why, text: line.trim().slice(0, 140) };
        (/native-res-ok:\s*pixel art/i.test(line) ? allowed : findings).push(item);
        break;
      }
    });
    if (ASSET.test(file)) {
      const m = text.match(/dynamicResolutionSettings:\s*\n\s*enabled:\s*1/);
      if (m && m.index !== undefined) {
        findings.push({ file: rel, line: text.slice(0, m.index).split("\n").length + 1, why: "HDRP dynamic resolution is on", text: "enabled: 1" });
      }
    }
  }
  const missing = (rel: string, text: string, needs: RegExp, why: string) =>
    findings.push({ file: rel, line: text.slice(0, text.search(needs)).split("\n").length, why, text: "" });
  // The renderer and its pixel ratio may be set in different files.
  if (!web.some(([, t]) => RENDERER_SET.test(t))) {
    const hit = web.find(([, t]) => RENDERER.test(t));
    if (hit) missing(hit[0], hit[1], RENDERER, "creates a three.js renderer but nothing sets the pixel ratio, so it renders at 1x on a HiDPI screen");
  }
  for (const [rel, text] of web) {
    if (/@react-three\/fiber/.test(text) && BARE_CANVAS.test(text)) {
      missing(rel, text, BARE_CANVAS, "uses the R3F Canvas without dpr; its default is [1, 2], which clamps 3x phones");
    }
  }
  return { files, findings, allowed };
}

function main(): void {
  const args = Bun.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    console.log("usage: bun run native_res_lint.ts [PROJECT_DIR] [--json]");
    process.exit(0);
  }
  const root = path.resolve(args.find((a) => !a.startsWith("--")) ?? ".");
  let r;
  try {
    r = lint(root);
  } catch (e) {
    console.error(`native_res_lint: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(2);
  }
  if (args.includes("--json")) console.log(JSON.stringify(r, null, 2));
  else {
    for (const f of r.findings) console.log(`${f.file}:${f.line}  ${f.why}${f.text ? `\n    ${f.text}` : ""}`);
    for (const f of r.allowed) console.log(`allowed ${f.file}:${f.line}  ${f.text}`);
    console.log(`${r.findings.length ? "FAIL" : "PASS"}  ${r.findings.length} finding(s) in ${r.files} files`);
  }
  process.exit(r.findings.length ? 1 : 0);
}

if (import.meta.main) main();
