#!/usr/bin/env bun
/**
 * Compose a 1080x1920 mobile game UA video ad (Reels / TikTok / Shorts) with HyperFrames + GSAP.
 *
 * v2.7 studio capabilities (backward-compatible with v1/v2 manifests):
 *   - Adds beacons (pulsing world-space build-pad / rarity target rings + optional light
 *     pillar) and dock (beveled mobile card/ability tray with active lift & spent states)
 *   - Real moving video only (rejects still images, clips < 15 frames, widths < 720 px)
 *   - Per-shot crop (Lanczos-scaled), full-bleed edge-to-edge cover (zero black bars on
 *     shorter-aspect portrait clips), crisp hard cuts by default, plus whip-left,
 *     whip-up, zoom-punch, and optional crossfade transitions with overlap tails
 *   - Optional safeFrame: true rounded 856x856 showcase (opt-in fallback for
 *     landscape-only captures; keep portrait games full-bleed 1080x1920)
 *   - Live split-screen shots (vertical or horizontal edge-to-edge panes)
 *   - High-contrast double-ring tactile touch-dot cursor (default) or optional pointing
 *     hand SVG, with coordinate-synced expanding ripples (z-index 60 above clickable pills)
 *     and automatic idle hide
 *   - Camera punch-zooms/pans and damped impact screen shakes on #stage-wrap
 *   - Beveled mobile-game overlays: persistent header pill, glossy floating pills,
 *     auto-shrinking elastic FAIL/WIN stamps with vignette flash + auto-shake, glossy
 *     progress/danger meters (cleared past TikTok's right rail), and bold world-space
 *     pop callouts (+100, COMBO!)
 *   - Optional rewardCard collectible reveal card (rarity halo, portrait, title, stat pill)
 *   - Optional voiceover with sidechain music ducking + lower-safe balanced subtitles
 *     (warns when a subtitle duplicates an overlapping stamp line)
 *   - Alive breathing end-card (bright live blurred moving backdrop, rising bokeh
 *     particles, rotating halo ring, floating swaying icon, continuous pulsing sheen CTA
 *     pill, and authentic two-line App Store / Google Play badges via storeBadges)
 *
 * Usage:
 *   bun run reels_compose.ts MANIFEST.json --out OUT.mp4
 *     [--work-dir DIR] [--quality draft|standard|high] [--dry-run] [--json]
 *
 * Exit: 0 success, 1 validation/render error, 2 bad input or missing dependency.
 */

import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const W = 1080;
const H = 1920;
const FPS = 30;
const HANDLE = 0.25;
const CROSSFADE = 0.4;
const WHIP_DUR = 0.24;
const PUNCH_DUR = 0.22;
const CAP_OUT = 0.16;
const CAP_IN = 0.2;
const HF_VERSION = "hyperframes@0.9.33";
const SAFE = { left: 65, right: 940, top: 270, bottom: 1248 } as const;
const SAFE_CY = (SAFE.top + SAFE.bottom) / 2;
const SAFE_W = SAFE.right - SAFE.left;
const SAFE_BOX = { left: 72, top: 368, size: 856 } as const;
const FULL_CENTER = W / 2;
const END_CENTER = 540;

const STILL_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif", ".tiff", ".svg"]);
const SPEC_DUMP_RE = /[·|•]/g;
const VALID_ENTERS = new Set(["cut", "crossfade", "whip-left", "whip-up", "zoom-punch"]);

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SplitPaneSpec {
  src: string;
  start?: number;
  speed?: number;
  focusY?: number;
  crop?: CropRect;
  label?: string;
  labelBg?: string;
  labelColor?: string;
}

interface SplitSpec {
  direction: "vertical" | "horizontal";
  first: SplitPaneSpec;
  second: SplitPaneSpec;
  dividerColor?: string;
}

interface ShotSpec {
  src?: string;
  split?: SplitSpec;
  start?: number;
  dur: number;
  speed?: number;
  focusY?: number;
  zoom?: [number, number];
  crop?: CropRect;
  caption?: string;
  enter?: "cut" | "crossfade" | "whip-left" | "whip-up" | "zoom-punch";
}

interface CameraMoveSpec {
  atSec: number;
  dur: number;
  scale?: number;
  x?: number;
  y?: number;
  ease?: string;
}

interface ShakeSpec {
  atSec: number;
  dur: number;
  intensityPx?: number;
}

interface TouchSpec {
  atSec: number;
  x: number;
  y: number;
  action: "appear" | "move" | "tap" | "drag" | "hold" | "hide";
  toX?: number;
  toY?: number;
  dur?: number;
  rippleColor?: string;
}

interface HeaderOverlay {
  kind: "header";
  text: string;
  startSec?: number;
  dur?: number;
  bg?: string;
  color?: string;
}

interface PillOverlay {
  kind: "pill";
  text: string;
  atSec: number;
  dur: number;
  x: number;
  y: number;
  align?: "left" | "right";
  bg?: string;
  color?: string;
}

interface StampOverlay {
  kind: "stamp";
  text: string;
  style?: "fail" | "win" | "combo" | "danger";
  atSec: number;
  dur: number;
  y?: number;
  flash?: boolean;
  shake?: boolean;
}

interface MeterOverlay {
  kind: "meter";
  label?: string;
  atSec: number;
  dur: number;
  fromPct: number;
  toPct: number;
  colorFrom?: string;
  colorTo?: string;
  y?: number;
}

type OverlaySpec = HeaderOverlay | PillOverlay | StampOverlay | MeterOverlay;

interface SubtitleSpec {
  startSec: number;
  endSec: number;
  text: string;
  y?: number;
}

interface VoiceoverClipSpec {
  file: string;
  atSec?: number;
  gainDb?: number;
}

interface SfxSpec {
  file: string;
  atSec: number;
  gainDb?: number;
}

interface BriefSpec {
  thesis: string;
  archetype?: string;
  coreVerb?: string;
  honestClaim?: string;
}

interface CalloutSpec {
  atSec: number;
  dur?: number;
  x: number;
  y: number;
  text: string;
  color?: string;
  bg?: string;
  risePx?: number;
  scale?: number;
}

interface RewardCardSpec {
  atSec: number;
  dur: number;
  image: string;
  badge?: string;
  title: string;
  subtitle?: string;
  stat?: string;
  accent?: string;
}

interface BeaconSpec {
  atSec: number;
  dur: number;
  x: number;
  y: number;
  color?: string;
  radiusPx?: number;
  pillar?: boolean;
}

interface DockCardSpec {
  label: string;
  cost?: string;
  color?: string;
  activeAtSec?: number;
  spentAtSec?: number;
}

interface DockSpec {
  atSec?: number;
  dur?: number;
  y?: number;
  cards: DockCardSpec[];
}

interface Manifest {
  title: string;
  endLine?: string;
  ctaText?: string;
  endCtaTap?: boolean;
  endCtaTapOffsetSec?: number;
  showStoreBadges?: boolean;
  storeBadges?: "both" | "ios" | "android" | "none";
  cursorStyle?: "touch-dot" | "hand";
  safeFrame?: boolean;
  icon: string;
  rewardCard?: RewardCardSpec;
  font?: string;
  captionFont?: string;
  endWordmark?: string;
  hudAvoidY?: Array<[number, number]>;
  brief?: BriefSpec;
  theme?: {
    accent?: string;
    bgTop?: string;
    bgMid?: string;
    glow?: string;
    wordmarkColor?: string;
    ctaTextColor?: string;
  };
  music?: {
    file: string;
    start?: number;
    gainDb?: number;
  };
  voiceover?: VoiceoverClipSpec;
  voiceovers?: VoiceoverClipSpec[];
  subtitleStyle?: "clean" | "pill";
  calloutStyle?: "sans" | "display";
  sfx?: SfxSpec[];
  audio?: string;
  shots: ShotSpec[];
  cameraMoves?: CameraMoveSpec[];
  shakes?: ShakeSpec[];
  touches?: TouchSpec[];
  overlays?: OverlaySpec[];
  beacons?: BeaconSpec[];
  dock?: DockSpec;
  callouts?: CalloutSpec[];
  subtitles?: SubtitleSpec[];
  endCardDur?: number;
  endTransition?: "flash" | "crossfade";
  dir?: "ltr" | "rtl";
  lang?: string;
}

interface ProbeInfo {
  width: number;
  height: number;
  duration: number;
  nbFrames: number;
  bitRate: number;
}

const HF_ENV = {
  ...process.env,
  CI: "1",
  HYPERFRAMES_NO_TELEMETRY: "1",
  DO_NOT_TRACK: "1",
  HYPERFRAMES_SKIP_SKILLS: "1",
};

function runSync(cmd: string[], cwd?: string): string {
  const proc = Bun.spawnSync(cmd, { stdout: "pipe", stderr: "pipe", cwd, env: HF_ENV });
  const stdout = proc.stdout.toString();
  const stderr = proc.stderr.toString();
  if (proc.exitCode !== 0) {
    // Keep stdout lint/check findings first so stderr progress bars never bury them.
    const parts: string[] = [];
    if (stdout.trim()) parts.push(stdout.trim().slice(0, 1400));
    if (stderr.trim()) parts.push(`--- stderr ---\n${stderr.trim().slice(-600)}`);
    throw new Error(`${cmd.slice(0, 3).join(" ")} failed (${proc.exitCode}): ${parts.join("\n")}`);
  }
  return stdout;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function captionHtml(text: string): string {
  return escapeHtml(text).replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');
}

function fixed(n: number): string {
  return Math.max(0, n).toFixed(3);
}

function signedFixed(n: number): string {
  return n.toFixed(3);
}

function resolveFrom(baseDir: string, p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(baseDir, p);
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function contrastTextForHex(hex: string): string {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return "#0b0f14";
  const raw = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? "#0b0f14" : "#ffffff";
}

function probeVideo(file: string): ProbeInfo {
  const out = runSync([
    "ffprobe", "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height,nb_frames,bit_rate,avg_frame_rate:format=duration,bit_rate",
    "-of", "json", file,
  ]);
  const parsed = JSON.parse(out) as {
    streams?: Array<{ width?: number; height?: number; nb_frames?: string; bit_rate?: string; avg_frame_rate?: string }>;
    format?: { duration?: string; bit_rate?: string };
  };
  const s = parsed.streams?.[0];
  if (!s || !s.width || !s.height) throw new Error(`No video stream in ${file}`);
  const duration = Number(parsed.format?.duration ?? 0);
  const parsedFrames = Number(s.nb_frames ?? 0);
  const nbFrames = Number.isFinite(parsedFrames) && parsedFrames > 0 ? parsedFrames : Math.round(duration * FPS);
  const bitRate = Number(s.bit_rate ?? parsed.format?.bit_rate ?? 0);
  return { width: s.width, height: s.height, duration, nbFrames, bitRate };
}

function probeDuration(file: string): number {
  const out = runSync(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number(out.trim()) || 0;
}

function validateClipRef(
  label: string,
  src: string,
  crop: CropRect | undefined,
  baseDir: string,
  skipProbe: boolean,
  errors: string[],
  warnings: string[],
  minCropDim = 720,
): void {
  const ext = path.extname(src).toLowerCase();
  if (STILL_EXTS.has(ext)) {
    errors.push(`${label}.src "${src}" is a still image (${ext}); still images are banned in Reels ads — use real moving video`);
    return;
  }
  const abs = resolveFrom(baseDir, src);
  if (!existsSync(abs)) {
    errors.push(`${label}.src not found: ${src}`);
    return;
  }
  if (crop) {
    const { x, y, w, h } = crop;
    if (![x, y, w, h].every((v) => Number.isFinite(v))) {
      errors.push(`${label}.crop must contain finite numbers {x, y, w, h}`);
    } else if (x < 0 || y < 0) {
      errors.push(`${label}.crop x/y must be >= 0 (got x=${x}, y=${y})`);
    } else if (w < minCropDim || h < minCropDim) {
      errors.push(`${label}.crop size ${w}x${h} is below ${minCropDim}px minimum (upscaling creates blurry video)`);
    } else if (minCropDim >= 720 && w < 1080) {
      warnings.push(`${label}.crop width ${w}px is below native 1080px; capture at 1440x2560 for crisp tight crops`);
    }
  }
  if (!skipProbe) {
    try {
      const info = probeVideo(abs);
      if (info.duration < 0.5 || info.nbFrames < 15) {
        errors.push(`${label}.src "${src}" is too short/static (${info.duration.toFixed(2)}s, ${info.nbFrames} frames)`);
      }
      if (info.width < 720) {
        errors.push(`${label}.src "${src}" width ${info.width}px is below 720px minimum (upscaling creates blurry video)`);
      } else if (info.width < 1080) {
        warnings.push(`${label}.src "${src}" width ${info.width}px is below native 1080px; prefer >= 1080px captures`);
      }
      if (crop && [crop.x, crop.y, crop.w, crop.h].every((v) => Number.isFinite(v))) {
        if (crop.x + crop.w > info.width || crop.y + crop.h > info.height) {
          errors.push(
            `${label}.crop (${crop.x},${crop.y} ${crop.w}x${crop.h}) exceeds source bounds ${info.width}x${info.height}`,
          );
        }
      }
      if (info.bitRate > 0 && info.bitRate < 2_000_000) {
        warnings.push(`${label}.src "${src}" bitrate ${(info.bitRate / 1e6).toFixed(1)} Mbps is low; record at 20 Mbps for sharp motion`);
      }
    } catch (err) {
      errors.push(`${label}.src probe failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

const defaultMeterY = (safeFrame?: boolean): number => (safeFrame ? 280 : SAFE.top + 115);

function validateManifest(manifest: Manifest, baseDir: string, skipProbe: boolean): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!manifest.title?.trim()) errors.push("title is required");
  if (!manifest.icon?.trim()) errors.push("icon path is required");
  else if (!existsSync(resolveFrom(baseDir, manifest.icon))) errors.push(`icon not found: ${manifest.icon}`);

  if (manifest.cursorStyle && manifest.cursorStyle !== "touch-dot" && manifest.cursorStyle !== "hand") {
    errors.push(`cursorStyle "${manifest.cursorStyle}" must be "touch-dot" or "hand"`);
  }
  if (manifest.font && !existsSync(resolveFrom(baseDir, manifest.font))) {
    errors.push(`font not found: ${manifest.font}`);
  }
  if (manifest.captionFont && !existsSync(resolveFrom(baseDir, manifest.captionFont))) {
    errors.push(`captionFont not found: ${manifest.captionFont}`);
  }
  if (manifest.endWordmark && !existsSync(resolveFrom(baseDir, manifest.endWordmark))) {
    errors.push(`endWordmark not found: ${manifest.endWordmark}`);
  }
  if (manifest.hudAvoidY) {
    for (let i = 0; i < manifest.hudAvoidY.length; i++) {
      const band = manifest.hudAvoidY[i];
      if (!Array.isArray(band) || band.length !== 2 || !Number.isFinite(band[0]) || !Number.isFinite(band[1]) || band[0] >= band[1]) {
        errors.push(`hudAvoidY[${i}] must be [yMin, yMax] with yMin < yMax`);
      }
    }
  }
  if (manifest.voiceover) {
    if (!manifest.voiceover.file?.trim() || !existsSync(resolveFrom(baseDir, manifest.voiceover.file))) {
      errors.push(`voiceover.file not found: ${manifest.voiceover.file ?? "(empty)"}`);
    }
  }
  if (manifest.voiceovers) {
    for (let i = 0; i < manifest.voiceovers.length; i++) {
      const v = manifest.voiceovers[i];
      if (!v.file?.trim() || !existsSync(resolveFrom(baseDir, v.file))) {
        errors.push(`voiceovers[${i}].file not found: ${v.file ?? "(empty)"}`);
      }
    }
  }
  if (manifest.subtitleStyle && manifest.subtitleStyle !== "clean" && manifest.subtitleStyle !== "pill") {
    errors.push(`subtitleStyle "${manifest.subtitleStyle}" must be "clean" or "pill"`);
  }

  if (manifest.endLine) {
    const seps = (manifest.endLine.match(SPEC_DUMP_RE) ?? []).length;
    if (seps >= 2) {
      errors.push(
        `endLine "${manifest.endLine}" looks like a feature-spec dump (${seps} separators); use one short human line such as "Available on iPhone and Android"`,
      );
    }
    if (manifest.endLine.length > 48) {
      warnings.push(`endLine is ${manifest.endLine.length} chars; keep under ~42 chars for fast mobile reading`);
    }
    const resolvedCta = manifest.ctaText === undefined ? "Play Free" : manifest.ctaText;
    if (/\bfree\b/i.test(manifest.endLine) && /\bfree\b/i.test(resolvedCta)) {
      warnings.push(
        `endLine "${manifest.endLine}" and ctaText "${resolvedCta}" both contain "Free"; use "Available on iPhone and Android" with "Play Free"`,
      );
    }
  }

  if (!Array.isArray(manifest.shots) || manifest.shots.length === 0) {
    errors.push("shots must be a non-empty array of real moving video clips");
    return { errors, warnings };
  }

  if (!manifest.brief?.thesis?.trim() && manifest.shots.length >= 2) {
    warnings.push("brief.thesis is missing; write an install thesis before assembling multi-shot UA ads");
  }

  let crossfadeCount = 0;
  let captionCount = 0;
  let hasSplit = false;

  for (let i = 0; i < manifest.shots.length; i++) {
    const shot = manifest.shots[i];
    if (!Number.isFinite(shot.dur) || shot.dur < 0.5) {
      errors.push(`shots[${i}].dur must be >= 0.5 s`);
      continue;
    }
    if (shot.enter && !VALID_ENTERS.has(shot.enter)) {
      errors.push(`shots[${i}].enter "${shot.enter}" must be one of: ${Array.from(VALID_ENTERS).join(", ")}`);
    }
    if (i > 0 && shot.enter === "crossfade") crossfadeCount++;
    if (shot.caption?.trim()) captionCount++;

    if (shot.split) {
      hasSplit = true;
      if (shot.split.direction !== "vertical" && shot.split.direction !== "horizontal") {
        errors.push(`shots[${i}].split.direction must be "vertical" or "horizontal"`);
        continue;
      }
      const minPaneCrop = shot.split.direction === "horizontal" ? 540 : 720;
      if (!shot.split.first?.src) errors.push(`shots[${i}].split.first.src is required`);
      else validateClipRef(`shots[${i}].split.first`, shot.split.first.src, shot.split.first.crop, baseDir, skipProbe, errors, warnings, minPaneCrop);
      if (!shot.split.second?.src) errors.push(`shots[${i}].split.second.src is required`);
      else validateClipRef(`shots[${i}].split.second`, shot.split.second.src, shot.split.second.crop, baseDir, skipProbe, errors, warnings, minPaneCrop);
    } else if (shot.src) {
      validateClipRef(`shots[${i}]`, shot.src, shot.crop, baseDir, skipProbe, errors, warnings, 720);
    } else {
      errors.push(`shots[${i}] must specify either "src" or "split"`);
    }
  }

  const hasTouches = (manifest.touches?.length ?? 0) > 0;
  const hasOverlays = (manifest.overlays?.length ?? 0) > 0;
  const hasVo = Boolean(manifest.voiceover) || (manifest.voiceovers?.length ?? 0) > 0 || (manifest.subtitles?.length ?? 0) > 0;
  if (manifest.shots.length >= 3 && crossfadeCount >= 2 && captionCount >= 3 && !hasTouches && !hasOverlays && !hasSplit && !hasVo) {
    warnings.push(
      "Formulaic montage detected (3+ crossfaded captioned clips with no touch cursor, overlays, split-screen, or voiceover); prefer continuous single-take, fail->redemption, split-screen, or VO archetypes",
    );
  }

  if (manifest.touches) {
    for (let i = 0; i < manifest.touches.length; i++) {
      const t = manifest.touches[i];
      if (!["appear", "move", "tap", "drag", "hold", "hide"].includes(t.action)) {
        errors.push(`touches[${i}].action "${t.action}" is invalid`);
      }
      if (!Number.isFinite(t.atSec) || t.atSec < 0) errors.push(`touches[${i}].atSec must be >= 0`);
      if (!Number.isFinite(t.x) || !Number.isFinite(t.y)) errors.push(`touches[${i}] requires finite x and y`);
      if (t.action === "drag" && (!Number.isFinite(t.toX) || !Number.isFinite(t.toY))) {
        errors.push(`touches[${i}] drag requires finite toX and toY`);
      }
    }
  }

  if (manifest.overlays) {
    for (let i = 0; i < manifest.overlays.length; i++) {
      const o = manifest.overlays[i];
      if (o.kind === "meter") {
        if (!Number.isFinite(o.fromPct) || !Number.isFinite(o.toPct)) {
          errors.push(`overlays[${i}] meter requires finite fromPct and toPct`);
        }
      } else if (o.kind === "pill" || o.kind === "stamp" || o.kind === "header") {
        if (!o.text?.trim()) errors.push(`overlays[${i}] ${o.kind} requires text`);
      } else {
        errors.push(`overlays[${i}].kind is invalid`);
      }
    }
  }

  if (manifest.beacons) {
    for (let i = 0; i < manifest.beacons.length; i++) {
      const b = manifest.beacons[i];
      if (!Number.isFinite(b.atSec) || b.atSec < 0) errors.push(`beacons[${i}].atSec must be >= 0`);
      if (!Number.isFinite(b.dur) || b.dur < 0.2) errors.push(`beacons[${i}].dur must be >= 0.2 s`);
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) errors.push(`beacons[${i}] requires finite x and y`);
    }
  }

  if (manifest.dock) {
    if (!Array.isArray(manifest.dock.cards) || manifest.dock.cards.length === 0) {
      errors.push("dock.cards must be a non-empty array");
    } else {
      for (let i = 0; i < manifest.dock.cards.length; i++) {
        if (!manifest.dock.cards[i].label?.trim()) errors.push(`dock.cards[${i}].label is required`);
      }
    }
  }

  if (manifest.callouts) {
    for (let i = 0; i < manifest.callouts.length; i++) {
      const c = manifest.callouts[i];
      if (!Number.isFinite(c.atSec) || c.atSec < 0) errors.push(`callouts[${i}].atSec must be >= 0`);
      if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) errors.push(`callouts[${i}] requires finite x and y`);
      if (!c.text?.trim()) errors.push(`callouts[${i}].text is required`);
    }
  }

  if (manifest.rewardCard) {
    const rc = manifest.rewardCard;
    if (!Number.isFinite(rc.atSec) || rc.atSec < 0) errors.push("rewardCard.atSec must be >= 0");
    if (!Number.isFinite(rc.dur) || rc.dur < 0.4) errors.push("rewardCard.dur must be >= 0.4 s");
    if (!rc.title?.trim()) errors.push("rewardCard.title is required");
    if (!rc.image?.trim() || !existsSync(resolveFrom(baseDir, rc.image))) {
      errors.push(`rewardCard.image not found: ${rc.image ?? "(empty)"}`);
    }
  }

  if (manifest.storeBadges && !["both", "ios", "android", "none"].includes(manifest.storeBadges)) {
    errors.push(`storeBadges "${manifest.storeBadges}" must be "both", "ios", "android", or "none"`);
  }
  if (manifest.endTransition && manifest.endTransition !== "flash" && manifest.endTransition !== "crossfade") {
    errors.push(`endTransition "${manifest.endTransition}" must be "flash" or "crossfade"`);
  }

  if (manifest.overlays && manifest.subtitles) {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const stamps = manifest.overlays.filter((o): o is StampOverlay => o.kind === "stamp" && Boolean(o.text?.trim()));
    const meters = manifest.overlays.filter((o): o is MeterOverlay => o.kind === "meter" && Boolean(o.label?.trim()));
    const defaultStampY = manifest.safeFrame ? 730 : 640;
    for (let i = 0; i < manifest.subtitles.length; i++) {
      const sub = manifest.subtitles[i];
      const subNorm = norm(sub.text ?? "");
      if (!subNorm) continue;
      const subY = sub.y ?? 1070;
      for (const st of stamps) {
        const stNorm = norm(st.text);
        const stEnd = st.atSec + st.dur;
        if (sub.startSec < stEnd && sub.endSec > st.atSec) {
          if (stNorm && subNorm === stNorm) {
            warnings.push(
              `subtitles[${i}] "${sub.text}" duplicates overlapping stamp "${st.text}" (${st.atSec.toFixed(2)}-${stEnd.toFixed(2)}s); omit one`,
            );
          }
          const stY = st.y ?? defaultStampY;
          if (Math.abs(subY - stY) < 180) {
            warnings.push(
              `subtitles[${i}] "${sub.text}" (y=${subY}) overlaps vertically with stamp "${st.text}" (y=${stY}) during ${st.atSec.toFixed(2)}-${stEnd.toFixed(2)}s; separate by >= 180px`,
            );
          }
        }
      }
      for (const mt of meters) {
        const mNorm = norm(mt.label ?? "");
        const mEnd = mt.atSec + mt.dur;
        if (sub.startSec >= mEnd || sub.endSec <= mt.atSec) continue;
        if (mNorm && (subNorm === mNorm || (mNorm.length >= 4 && (subNorm.includes(mNorm) || mNorm.includes(subNorm))))) {
          warnings.push(
            `subtitles[${i}] "${sub.text}" duplicates overlapping meter label "${mt.label}" (${mt.atSec.toFixed(2)}-${mEnd.toFixed(2)}s); omit one`,
          );
        }
        const mtY = mt.y ?? defaultMeterY(manifest.safeFrame);
        if (Math.abs(subY - mtY) < 86) {
          warnings.push(
            `subtitles[${i}] "${sub.text}" (y=${subY}) collides vertically with meter "${mt.label ?? "meter"}" (y=${mtY}) during ${mt.atSec.toFixed(2)}-${mEnd.toFixed(2)}s; separate by >= 86px`,
          );
        }
      }
    }
  }
  if (manifest.subtitles && manifest.hudAvoidY) {
    for (let i = 0; i < manifest.subtitles.length; i++) {
      const sub = manifest.subtitles[i];
      if (!sub.text?.trim()) continue;
      const subY = sub.y ?? 1070;
      for (const [yMin, yMax] of manifest.hudAvoidY) {
        if (subY >= yMin - 30 && subY <= yMax + 30) {
          warnings.push(
            `subtitles[${i}] "${sub.text}" (y=${subY}) overlaps hudAvoidY band [${yMin}, ${yMax}]; move subtitle into clean frame space`,
          );
        }
      }
    }
  }

  const totalShotsDur = manifest.shots.reduce((s, sh) => s + (Number.isFinite(sh.dur) ? sh.dur : 0), 0);
  if (!manifest.captionFont && ((manifest.subtitles?.length ?? 0) > 0 || (manifest.overlays?.length ?? 0) > 0)) {
    warnings.push(
      "captionFont is unset; subtitles/overlays will fall back to generic system sans instead of a shipped game font",
    );
  }
  if (
    totalShotsDur >= 6.0 &&
    (manifest.voiceovers?.length ?? 0) === 0 &&
    (manifest.subtitles?.length ?? 0) === 0 &&
    (manifest.overlays?.length ?? 0) === 0 &&
    (manifest.touches?.length ?? 0) === 0
  ) {
    warnings.push(
      "gameplay has no voiceover, subtitles, overlays, or touch indicators — bare raw gameplay rarely converts on paid feeds",
    );
  }
  const estTotalDur = totalShotsDur + (manifest.endCardDur ?? 2.5);
  if (estTotalDur < 8.0 || estTotalDur > 15.0) {
    warnings.push(
      `estimated duration ${estTotalDur.toFixed(2)}s is outside the 8-15s Reels target (15s max); tighten or choose length to match the story beat`,
    );
  }

  return { errors, warnings };
}

function cutClipToFile(
  clipFile: string,
  opts: { start: number; dur: number; speed: number; lead: number; tail: number; crop?: CropRect; targetW: number; targetH?: number; fillExact?: boolean },
  out: string,
): { height: number } {
  const info = probeVideo(clipFile);
  const sourceStart = Math.max(0, opts.start - opts.lead * opts.speed);
  const sourceLength = (opts.dur + opts.lead + opts.tail) * opts.speed;
  if (info.duration > 0 && sourceStart + sourceLength > info.duration + 0.25) {
    // Clamp gracefully if a clip ends slightly short of a whip tail handle.
    if (info.duration > 0 && sourceStart + (opts.dur + opts.lead) * opts.speed > info.duration + 0.2) {
      throw new Error(
        `${path.basename(clipFile)}: needs ${fixed(sourceStart + sourceLength)}s from ${fixed(sourceStart)}s, clip is ${fixed(info.duration)}s`,
      );
    }
  }
  const actualLength = info.duration > 0 ? Math.min(sourceLength, Math.max(0.2, info.duration - sourceStart)) : sourceLength;
  let cropFilter = "";
  let srcW = info.width;
  let srcH = info.height;
  if (opts.crop) {
    const cx = Math.floor(opts.crop.x / 2) * 2;
    const cy = Math.floor(opts.crop.y / 2) * 2;
    const cw = Math.floor(opts.crop.w / 2) * 2;
    const ch = Math.floor(opts.crop.h / 2) * 2;
    cropFilter = `crop=${cw}:${ch}:${cx}:${cy},`;
    srcW = cw;
    srcH = ch;
  }

  let scaleFilter: string;
  let height: number;
  const scaledH = Math.round((opts.targetW * srcH) / srcW / 2) * 2;
  if (opts.targetH && (opts.fillExact || scaledH < opts.targetH)) {
    height = opts.targetH;
    scaleFilter = `scale=${opts.targetW}:${opts.targetH}:force_original_aspect_ratio=increase:flags=lanczos:in_range=auto:out_range=tv:out_color_matrix=bt709,crop=${opts.targetW}:${opts.targetH}`;
  } else {
    height = scaledH;
    scaleFilter = `scale=${opts.targetW}:${height}:flags=lanczos:in_range=auto:out_range=tv:out_color_matrix=bt709`;
  }

  const vf = `setpts=PTS/${opts.speed},${cropFilter}${scaleFilter},fps=${FPS},format=yuv420p`;
  runSync([
    "ffmpeg", "-nostdin", "-v", "error", "-y",
    "-ss", fixed(sourceStart),
    "-t", fixed(actualLength),
    "-i", clipFile,
    "-an",
    "-vf", vf,
    "-c:v", "libx264", "-crf", "16", "-preset", "medium",
    "-g", String(FPS), "-keyint_min", String(FPS), "-sc_threshold", "0",
    "-pix_fmt", "yuv420p",
    "-color_range", "tv", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    "-x264-params", "colorprim=bt709:transfer=bt709:colormatrix=bt709:fullrange=off",
    "-movflags", "+faststart",
    out,
  ]);
  return { height };
}

function buildEndBackdrop(srcMp4: string, durSec: number, outBgMp4: string): void {
  const vf = "scale=270:480:force_original_aspect_ratio=increase,crop=270:480,gblur=sigma=15,eq=brightness=-0.03:saturation=1.42,scale=1080:1920:flags=bilinear,fps=30,format=yuv420p";
  runSync([
    "ffmpeg", "-nostdin", "-v", "error", "-y",
    "-stream_loop", "-1", "-i", srcMp4,
    "-t", fixed(durSec),
    "-an", "-vf", vf,
    "-c:v", "libx264", "-crf", "23", "-preset", "veryfast",
    "-g", String(FPS), "-keyint_min", String(FPS), "-sc_threshold", "0",
    "-pix_fmt", "yuv420p",
    "-color_range", "tv", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    "-movflags", "+faststart",
    outBgMp4,
  ]);
}
function buildBlurredBg(srcMp4: string, outBgMp4: string): void {
  const vf = "scale=270:480:force_original_aspect_ratio=increase,crop=270:480,gblur=sigma=18,eq=brightness=-0.22:saturation=1.22,scale=1080:1920:flags=bilinear,fps=30,format=yuv420p";
  runSync([
    "ffmpeg", "-nostdin", "-v", "error", "-y", "-i", srcMp4,
    "-an", "-vf", vf,
    "-c:v", "libx264", "-crf", "24", "-preset", "veryfast",
    "-g", String(FPS), "-keyint_min", String(FPS), "-sc_threshold", "0",
    "-pix_fmt", "yuv420p",
    "-color_range", "tv", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    "-movflags", "+faststart",
    outBgMp4,
  ]);
}

function measureMeanDb(file: string): number | null {
  const proc = Bun.spawnSync(["ffmpeg", "-nostdin", "-i", file, "-af", "volumedetect", "-f", "null", "-"], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const m = proc.stderr.toString().match(/mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/);
  return m ? Number(m[1]) : null;
}

function measureLoudnorm(file: string): { I: string; TP: string; LRA: string; thresh: string; offset: string } | null {
  const proc = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-i", file, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
    { stdout: "pipe", stderr: "pipe" },
  );
  const stderr = proc.stderr.toString();
  const match = stderr.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as Record<string, string>;
    return {
      I: parsed.input_i,
      TP: parsed.input_tp,
      LRA: parsed.input_lra,
      thresh: parsed.input_thresh,
      offset: parsed.target_offset,
    };
  } catch {
    return null;
  }
}

function buildSoundtrack(manifest: Manifest, baseDir: string, totalSec: number, outMp3: string): void {
  const tmpWav = outMp3.replace(/\.mp3$/i, ".raw.wav");
  if (manifest.audio) {
    const src = resolveFrom(baseDir, manifest.audio);
    runSync([
      "ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src,
      "-t", fixed(totalSec),
      "-af", `apad=whole_dur=${fixed(totalSec)},afade=t=in:d=0.12,afade=t=out:st=${fixed(Math.max(0, totalSec - 0.15))}:d=0.15`,
      "-ar", "48000", "-ac", "2", tmpWav,
    ]);
  } else if (manifest.music || manifest.voiceover || (manifest.voiceovers?.length ?? 0) > 0) {
    const inputs: string[] = [];
    const chains: string[] = [];
    const buses: string[] = [];
    let idx = 0;

    let musIdx: number | null = null;
    if (manifest.music) {
      musIdx = idx++;
      inputs.push("-ss", fixed(manifest.music.start ?? 0), "-stream_loop", "-1", "-i", resolveFrom(baseDir, manifest.music.file));
    }

    const voList: VoiceoverClipSpec[] = [];
    if (manifest.voiceover) voList.push(manifest.voiceover);
    if (manifest.voiceovers) voList.push(...manifest.voiceovers);
    const voStartIdx = idx;
    for (const v of voList) {
      inputs.push("-i", resolveFrom(baseDir, v.file));
      idx++;
    }

    const sfx = manifest.sfx ?? [];
    const sfxStartIdx = idx;
    for (const hit of sfx) {
      inputs.push("-i", resolveFrom(baseDir, hit.file));
      idx++;
    }

    if (voList.length > 0) {
      const voLabels: string[] = [];
      for (let i = 0; i < voList.length; i++) {
        const voFile = resolveFrom(baseDir, voList[i].file);
        const ms = Math.max(0, Math.round((voList[i].atSec ?? 0) * 1000));
        const meanDb = measureMeanDb(voFile);
        // Avoid single-pass loudnorm on short (< 3 s) TTS clips: its 3 s lookahead
        // window can emit silence and truncate amix buses.
        const autoGain = meanDb !== null && Number.isFinite(meanDb) ? clamp(-15.5 - meanDb, -12, 18) : 0;
        const g = fixed(autoGain + (voList[i].gainDb ?? 0));
        const lbl = `voc${i}`;
        chains.push(
          `[${voStartIdx + i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${g}dB,alimiter=limit=0.94:attack=5:release=50,adelay=${ms}|${ms}[${lbl}]`,
        );
        voLabels.push(`[${lbl}]`);
      }
      if (voLabels.length === 1) {
        chains.push(`${voLabels[0]}apad=whole_dur=${fixed(totalSec)},atrim=duration=${fixed(totalSec)}[vo_raw]`);
      } else {
        chains.push(`${voLabels.join("")}amix=inputs=${voLabels.length}:normalize=0:dropout_transition=0,apad=whole_dur=${fixed(totalSec)},atrim=duration=${fixed(totalSec)}[vo_raw]`);
      }
    }

    if (voList.length > 0 && musIdx !== null) {
      const musicGain = manifest.music!.gainDb ?? -14;
      chains.push(`[${musIdx}:a]atrim=duration=${fixed(totalSec)},asetpts=PTS-STARTPTS,volume=${musicGain}dB,aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${fixed(totalSec)},atrim=duration=${fixed(totalSec)}[mus_raw]`);
      chains.push(`[vo_raw]asplit=2[vo_mix][vo_sc]`);
      chains.push(`[mus_raw][vo_sc]sidechaincompress=threshold=0.04:ratio=3.5:attack=15:release=140:makeup=1[mus_duck]`);
      buses.push("[mus_duck]", "[vo_mix]");
    } else if (musIdx !== null) {
      const musicGain = manifest.music!.gainDb ?? -3;
      chains.push(`[${musIdx}:a]atrim=duration=${fixed(totalSec)},asetpts=PTS-STARTPTS,volume=${musicGain}dB,aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${fixed(totalSec)},atrim=duration=${fixed(totalSec)}[mus]`);
      buses.push("[mus]");
    } else if (voList.length > 0) {
      buses.push("[vo_raw]");
    }

    if (sfx.length > 0) {
      const sfxLabels: string[] = [];
      for (let i = 0; i < sfx.length; i++) {
        const ms = Math.max(0, Math.round(sfx[i].atSec * 1000));
        const g = sfx[i].gainDb ?? -2;
        const lbl = `sx${i}`;
        chains.push(`[${sfxStartIdx + i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${g}dB,adelay=${ms}|${ms}[${lbl}]`);
        sfxLabels.push(`[${lbl}]`);
      }
      chains.push(`${sfxLabels.join("")}amix=inputs=${sfx.length}:normalize=0:dropout_transition=0,apad=whole_dur=${fixed(totalSec)},atrim=duration=${fixed(totalSec)}[sfxbus]`);
      buses.push("[sfxbus]");
    }

    if (buses.length === 1) {
      chains.push(`${buses[0]}afade=t=in:d=0.10,afade=t=out:st=${fixed(Math.max(0, totalSec - 0.15))}:d=0.15[out]`);
    } else {
      chains.push(`${buses.join("")}amix=inputs=${buses.length}:normalize=0:dropout_transition=0,atrim=duration=${fixed(totalSec)},afade=t=in:d=0.10,afade=t=out:st=${fixed(Math.max(0, totalSec - 0.15))}:d=0.15[out]`);
    }

    runSync([
      "ffmpeg", "-nostdin", "-v", "error", "-y",
      ...inputs,
      "-filter_complex", chains.join(";"),
      "-map", "[out]",
      "-t", fixed(totalSec),
      "-ar", "48000", "-ac", "2", tmpWav,
    ]);
  } else {
    throw new Error("Provide 'audio', 'music', or 'voiceover' (with optional 'sfx') in the manifest");
  }

  const ln = measureLoudnorm(tmpWav);
  let af = "loudnorm=I=-14:TP=-1.5:LRA=11";
  if (ln && Number(ln.I) < -22) {
    af = "alimiter=limit=0.65:level=disabled,loudnorm=I=-14:TP=-1.5:LRA=11";
  } else if (ln && Number.isFinite(Number(ln.I))) {
    af = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${ln.I}:measured_TP=${ln.TP}:measured_LRA=${ln.LRA}:measured_thresh=${ln.thresh}:offset=${ln.offset}:linear=true`;
  }
  runSync([
    "ffmpeg", "-nostdin", "-v", "error", "-y", "-i", tmpWav,
    "-af", af,
    "-t", fixed(totalSec),
    "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "192k", outMp3,
  ]);
  rmSync(tmpWav, { force: true });
}

interface PlacedShot {
  spec: ShotSpec;
  index: number;
  start: number;
  lead: number;
  tail: number;
  shotRel?: string;
  bgRel?: string;
  splitFirstRel?: string;
  splitSecondRel?: string;
  height: number;
  top: number;
}

function emitShake(tl: string[], atSec: number, dur: number, intensityPx: number, total: number): void {
  const steps = 8;
  const stepDur = dur / steps;
  for (let s = 0; s < steps; s++) {
    const t = atSec + s * stepDur;
    if (t >= total) break;
    const damp = 1 - s / steps;
    const dirX = s % 2 === 0 ? 1 : -1;
    const dirY = s % 3 === 0 ? -0.7 : 0.65;
    const px = signedFixed(dirX * intensityPx * damp);
    const py = signedFixed(dirY * intensityPx * damp);
    tl.push(`tl.to("#stage-wrap", { x: ${px}, y: ${py}, duration: ${fixed(stepDur)}, ease: "sine.inOut" }, ${fixed(t)});`);
  }
  const resetAt = Math.min(total - 0.04, atSec + dur);
  tl.push(`tl.to("#stage-wrap", { x: 0, y: 0, duration: 0.06, ease: "power2.out" }, ${fixed(resetAt)});`);
}

function buildHtml(
  manifest: Manifest,
  placed: PlacedShot[],
  endStart: number,
  total: number,
  fontFileName: string | null,
  captionFontFileName: string | null,
  endBgRel: string | null,
  rewardCardImageName: string | null,
  endWordmarkFileName: string | null = null,
): string {
  const accent = manifest.theme?.accent ?? "#34d399";
  const bgTop = manifest.theme?.bgTop ?? "#0d2a20";
  const bgMid = manifest.theme?.bgMid ?? "#050b0a";
  const glow = manifest.theme?.glow ?? "rgba(16,185,129,0.45)";
  const wordmarkColor = manifest.theme?.wordmarkColor ?? accent;
  const ctaText = manifest.ctaText === undefined ? "Play Free" : manifest.ctaText;
  const badgeMode = manifest.storeBadges ?? (manifest.showStoreBadges === false ? "none" : "both");
  const showStoreBadges = badgeMode !== "none";
  const ctaTextColor = manifest.theme?.ctaTextColor ?? contrastTextForHex(accent);
  const cursorStyle = manifest.cursorStyle ?? "touch-dot";
  const safeFrame = Boolean(manifest.safeFrame);
  const stageW = safeFrame ? SAFE_BOX.size : W;
  const stageH = safeFrame ? SAFE_BOX.size : H;
  const dir = manifest.dir ?? "ltr";
  const lang = manifest.lang ?? "en";

  const fontFaces: string[] = [];
  if (fontFileName) fontFaces.push(`@font-face { font-family: "Brand"; src: url("${fontFileName}"); font-display: block; }`);
  if (captionFontFileName) fontFaces.push(`@font-face { font-family: "CaptionFont"; src: url("${captionFontFileName}"); font-display: block; }`);
  const fontCss = fontFaces.join("\n      ");
  const sansStack = `"Avenir Next", "Helvetica Neue", Arial, sans-serif`;
  const captionStack = captionFontFileName ? `"CaptionFont", ${sansStack}` : sansStack;
  const titleStack = fontFileName ? `"Brand", ${sansStack}` : sansStack;
  const outlineShadow = (radiusPx: number, color: string, extra = ""): string => {
    const pts: string[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x = Math.round(Math.cos(a) * radiusPx * 10) / 10;
      const y = Math.round(Math.sin(a) * radiusPx * 10) / 10;
      pts.push(`${x}px ${y}px 0 ${color}`);
    }
    return extra ? `${pts.join(", ")}, ${extra}` : pts.join(", ");
  };

  const bgEls: string[] = [];
  const stageEls: string[] = [];
  const touchEls: string[] = [];
  const hudEls: string[] = [];
  const tl: string[] = [];

  let needsTopShade = false;
  for (const p of placed) {
    const id = `s${p.index}`;
    const visibleFrom = Math.max(0, p.start - p.lead);
    const duration = Math.min(total - visibleFrom, p.lead + p.spec.dur + p.tail);
    const focusY = p.spec.focusY ?? 0.45;
    const originY = Math.round(focusY * p.height);
    const enter = p.index === 0 ? "cut" : (p.spec.enter ?? "cut");
    const [z0, z1] = p.spec.zoom ?? [1.0, 1.02];

    if (safeFrame && p.bgRel) {
      bgEls.push(
        `<video id="bg-${p.index}" class="clip bg-video" src="${p.bgRel}" muted playsinline data-start="${fixed(visibleFrom)}" data-duration="${fixed(duration)}" data-track-index="${2 + p.index}" data-layout-allow-overlap="true" style="z-index:${2 + p.index}"></video>`,
      );
    }

    if (p.spec.split) {
      const split = p.spec.split;
      const divColor = split.dividerColor ?? "rgba(255,255,255,0.92)";
      const isVert = split.direction === "vertical";
      const firstStyle = isVert ? `left:0;top:0;width:${stageW}px;height:${stageH / 2}px` : `left:0;top:0;width:${stageW / 2}px;height:${stageH}px`;
      const secondStyle = isVert ? `left:0;top:${stageH / 2}px;width:${stageW}px;height:${stageH / 2}px` : `left:${stageW / 2}px;top:0;width:${stageW / 2}px;height:${stageH}px`;
      const divStyle = isVert ? `left:0;top:${stageH / 2 - 3}px;width:${stageW}px;height:6px` : `left:${stageW / 2 - 3}px;top:0;width:6px;height:${stageH}px`;

      const lbl1 = split.first.label?.trim()
        ? `<div class="split-label" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="left:${safeFrame ? 20 : SAFE.left + 16}px;top:${safeFrame ? 20 : SAFE.top + 16}px;background:${split.first.labelBg ?? "rgba(239,68,68,0.92)"};color:${split.first.labelColor ?? "#fff"}">${escapeHtml(split.first.label)}</div>`
        : "";
      const lbl2 = split.second.label?.trim()
        ? `<div class="split-label" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="left:${isVert ? (safeFrame ? 20 : SAFE.left + 16) : Math.round(stageW / 2) + 20}px;top:${isVert ? stageH / 2 + 20 : (safeFrame ? 20 : SAFE.top + 16)}px;background:${split.second.labelBg ?? accent};color:${split.second.labelColor ?? contrastTextForHex(accent)}">${escapeHtml(split.second.label)}</div>`
        : "";

      stageEls.push(
        `<div id="${id}" class="clip split-shot" data-start="${fixed(visibleFrom)}" data-duration="${fixed(duration)}" data-track-index="${10 + p.index}" data-layout-allow-overlap="true" style="z-index:${10 + p.index}">
          <video class="clip pane" src="${p.splitFirstRel}" muted playsinline data-start="${fixed(visibleFrom)}" data-duration="${fixed(duration)}" data-track-index="${10 + p.index}" data-layout-allow-overlap="true" style="${firstStyle}"></video>
          <video class="clip pane" src="${p.splitSecondRel}" muted playsinline data-start="${fixed(visibleFrom)}" data-duration="${fixed(duration)}" data-track-index="${10 + p.index}" data-layout-allow-overlap="true" style="${secondStyle}"></video>
          <div class="split-div" style="${divStyle};background:${divColor}"></div>
          ${lbl1}
          ${lbl2}
        </div>`,
      );
    } else {
      const topPx = safeFrame ? 0 : p.top;
      const heightPx = safeFrame ? SAFE_BOX.size : p.height;
      stageEls.push(
        `<video id="${id}" class="clip shot" src="${p.shotRel}" muted playsinline data-start="${fixed(visibleFrom)}" data-duration="${fixed(duration)}" data-track-index="${10 + p.index}" data-layout-allow-overlap="true" style="z-index:${10 + p.index};top:${topPx}px;height:${heightPx}px;width:${stageW}px;transform-origin:50% ${safeFrame ? Math.round(heightPx / 2) : originY}px"></video>`,
      );
      if (enter !== "zoom-punch") {
        tl.push(`tl.fromTo("#${id}", { scale: ${z0} }, { scale: ${z1}, duration: ${fixed(duration)}, ease: "none" }, ${fixed(visibleFrom)});`);
      }
    }

    if (enter === "crossfade") {
      tl.push(`tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: ${CROSSFADE}, ease: "sine.inOut" }, ${fixed(p.start - CROSSFADE / 2)});`);
    } else if (enter === "whip-left") {
      tl.push(`tl.fromTo("#${id}", { x: ${stageW}, opacity: 1 }, { x: 0, opacity: 1, duration: ${WHIP_DUR}, ease: "power3.out" }, ${fixed(p.start)});`);
    } else if (enter === "whip-up") {
      tl.push(`tl.fromTo("#${id}", { y: ${stageH}, opacity: 1 }, { y: 0, opacity: 1, duration: ${WHIP_DUR}, ease: "power3.out" }, ${fixed(p.start)});`);
    } else if (enter === "zoom-punch") {
      tl.push(`tl.fromTo("#${id}", { scale: 1.24, opacity: 1 }, { scale: ${z0}, opacity: 1, duration: ${PUNCH_DUR}, ease: "power3.out" }, ${fixed(p.start)});`);
      if (!p.spec.split && duration > PUNCH_DUR) {
        tl.push(`tl.to("#${id}", { scale: ${z1}, duration: ${fixed(duration - PUNCH_DUR)}, ease: "none" }, ${fixed(p.start + PUNCH_DUR)});`);
      }
    }

    if (p.spec.caption?.trim()) {
      if (!safeFrame) needsTopShade = true;
      const capId = `cap${p.index}`;
      const isFirst = p.index === 0;
      const shownFrom = isFirst ? 0 : p.start + 0.04;
      const exitEnd = Math.min(endStart, p.start + p.spec.dur - 0.04);
      const capDur = Math.max(0.4, exitEnd - shownFrom);
      hudEls.push(
        `<div id="${capId}" class="clip caption" data-start="${fixed(shownFrom)}" data-duration="${fixed(capDur)}" data-track-index="50" data-layout-allow-overlap="true" data-layout-allow-occlusion="true">${captionHtml(p.spec.caption)}</div>`,
      );
      if (isFirst && enter === "cut") {
        tl.push(`tl.set("#${capId}", { opacity: 1, y: 0 }, 0);`);
      } else {
        tl.push(`tl.fromTo("#${capId}", { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: ${CAP_IN}, ease: "sine.out" }, ${fixed(shownFrom)});`);
      }
      tl.push(`tl.to("#${capId}", { opacity: 0, duration: ${CAP_OUT}, ease: "sine.in" }, ${fixed(Math.max(shownFrom + 0.2, exitEnd - CAP_OUT))});`);
    }
  }

  // Camera moves on #stage-wrap (clamped inside zoom slack so full-bleed never exposes black edges).
  for (const cm of manifest.cameraMoves ?? []) {
    const vars: string[] = [];
    const sc = cm.scale ?? 1;
    if (cm.scale !== undefined) vars.push(`scale: ${cm.scale}`);
    if (cm.x !== undefined) {
      const maxX = safeFrame ? 400 : Math.floor(Math.max(0, sc - 1) * W * 0.45);
      vars.push(`x: ${clamp(cm.x, -maxX, maxX)}`);
    }
    if (cm.y !== undefined) {
      const maxY = safeFrame ? 400 : Math.floor(Math.max(0, sc - 1) * H * 0.45);
      vars.push(`y: ${clamp(cm.y, -maxY, maxY)}`);
    }
    vars.push(`duration: ${fixed(cm.dur)}`, `ease: "${cm.ease ?? "power2.inOut"}"`);
    tl.push(`tl.to("#stage-wrap", { ${vars.join(", ")} }, ${fixed(cm.atSec)});`);
  }

  for (const sh of manifest.shakes ?? []) {
    emitShake(tl, sh.atSec, sh.dur, sh.intensityPx ?? 18, endStart);
  }

  // Sleek mobile touch-dot (default) or optional pointing hand SVG + concentric ripples.
  const touches = manifest.touches ?? [];
  if (touches.length > 0) {
    const firstTouch = touches[0];
    const handInner = cursorStyle === "hand"
      ? `<svg viewBox="0 0 96 112" width="104" height="121" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M24 8C24 4.134 27.134 1 31 1C34.866 1 38 4.134 38 8V42C41 40 45 40 47.5 43C50.5 41 55.5 41.5 58 45C61.5 43.5 67 45 68.5 50.5L70.5 72C71 89 58 103 41.5 103C29 103 20.5 96.5 15 84.5L6.5 66C4.5 61.5 7 56.2 11.7 54.8C15.5 53.7 19.6 55.3 21.6 58.6L24 62.5V8Z" fill="rgba(255,255,255,0.96)" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>
          <path d="M38 42V58M48 44V58M58 46V60" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`
      : `<div class="touch-dot-inner"></div>`;

    touchEls.push(
      `<div id="touch-hand" class="clip ${cursorStyle === "hand" ? "cursor-hand" : "cursor-dot"}" data-start="0" data-duration="${fixed(endStart)}" data-track-index="60" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="z-index:60;opacity:0">${handInner}</div>`,
    );

    const pressScale = cursorStyle === "hand" ? 0.82 : 0.68;
    const pressRot = cursorStyle === "hand" ? -9 : 0;
    tl.push(`tl.set("#touch-hand", { x: ${firstTouch.x}, y: ${firstTouch.y}, opacity: 0, scale: 1, rotation: 0 }, 0);`);
    let rippleIdx = 0;
    for (let i = 0; i < touches.length; i++) {
      const ev = touches[i];
      const next = touches[i + 1];
      const t = clamp(ev.atSec, 0, Math.max(0, endStart - 0.05));
      if (ev.action === "appear") {
        tl.push(`tl.set("#touch-hand", { x: ${ev.x}, y: ${ev.y} }, ${fixed(t)});`);
        tl.push(`tl.to("#touch-hand", { opacity: 1, scale: 1, duration: 0.14, ease: "power2.out" }, ${fixed(t)});`);
      } else if (ev.action === "move") {
        const d = ev.dur ?? 0.3;
        tl.push(`tl.to("#touch-hand", { x: ${ev.x}, y: ${ev.y}, opacity: 1, duration: ${fixed(d)}, ease: "power2.inOut" }, ${fixed(t)});`);
      } else if (ev.action === "tap") {
        const rid = `ripple-${rippleIdx++}`;
        const rDur = 0.44;
        const rEnd = Math.min(endStart, t + rDur + 0.06);
        const rColor = ev.rippleColor ?? accent;
        touchEls.push(
          `<div id="${rid}" class="clip tap-ripple" data-start="${fixed(t)}" data-duration="${fixed(Math.max(0.1, rEnd - t))}" data-track-index="59" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="z-index:59;left:${Math.round(ev.x - 52)}px;top:${Math.round(ev.y - 52)}px;border-color:${rColor};box-shadow:0 0 28px ${rColor}"></div>`,
        );
        tl.push(`tl.to("#touch-hand", { x: ${ev.x}, y: ${ev.y}, opacity: 1, duration: 0.08, ease: "power2.out" }, ${fixed(Math.max(0, t - 0.08))});`);
        tl.push(`tl.to("#touch-hand", { scale: ${pressScale}, rotation: ${pressRot}, duration: 0.08, ease: "power2.in" }, ${fixed(t)});`);
        tl.push(`tl.to("#touch-hand", { scale: 1, rotation: 0, duration: 0.18, ease: "back.out(2)" }, ${fixed(t + 0.09)});`);
        tl.push(`tl.fromTo("#${rid}", { scale: 0.25, opacity: 0.95 }, { scale: 2.35, opacity: 0, duration: ${rDur}, ease: "power2.out" }, ${fixed(t)});`);
        if (!next || next.atSec - t > 0.55) {
          tl.push(`tl.to("#touch-hand", { opacity: 0, duration: 0.18, ease: "power2.in" }, ${fixed(Math.min(endStart - 0.05, t + 0.28))});`);
        }
      } else if (ev.action === "drag") {
        const d = ev.dur ?? 0.5;
        const rid = `ripple-${rippleIdx++}`;
        const rColor = ev.rippleColor ?? accent;
        const rEnd = Math.min(endStart, t + d + 0.2);
        touchEls.push(
          `<div id="${rid}" class="clip tap-ripple" data-start="${fixed(t)}" data-duration="${fixed(Math.max(0.15, rEnd - t))}" data-track-index="59" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="z-index:59;left:${Math.round(ev.x - 52)}px;top:${Math.round(ev.y - 52)}px;border-color:${rColor};box-shadow:0 0 24px ${rColor}"></div>`,
        );
        tl.push(`tl.to("#touch-hand", { x: ${ev.x}, y: ${ev.y}, opacity: 1, duration: 0.08, ease: "power2.out" }, ${fixed(Math.max(0, t - 0.08))});`);
        tl.push(`tl.to("#touch-hand", { scale: ${pressScale}, rotation: ${pressRot}, duration: 0.09, ease: "power2.in" }, ${fixed(t)});`);
        tl.push(`tl.fromTo("#${rid}", { scale: 0.25, opacity: 0.9 }, { scale: 2.0, opacity: 0, duration: 0.42, ease: "power2.out" }, ${fixed(t)});`);
        tl.push(`tl.to("#touch-hand", { x: ${ev.toX ?? ev.x}, y: ${ev.toY ?? ev.y}, duration: ${fixed(d)}, ease: "power2.inOut" }, ${fixed(t + 0.08)});`);
        tl.push(`tl.to("#touch-hand", { scale: 1, rotation: 0, duration: 0.14, ease: "power2.out" }, ${fixed(t + d + 0.08)});`);
        if (!next || next.atSec - (t + d) > 0.55) {
          tl.push(`tl.to("#touch-hand", { opacity: 0, duration: 0.18, ease: "power2.in" }, ${fixed(Math.min(endStart - 0.05, t + d + 0.26))});`);
        }
      } else if (ev.action === "hold") {
        const d = Math.max(0.4, ev.dur ?? 1.5);
        const rid = `ripple-${rippleIdx++}`;
        const rColor = ev.rippleColor ?? accent;
        const rEnd = Math.min(endStart, t + d + 0.16);
        const ringCount = Math.max(1, Math.floor(d / 0.65));
        touchEls.push(
          `<div id="${rid}" class="clip tap-ripple" data-start="${fixed(t)}" data-duration="${fixed(Math.max(0.2, rEnd - t))}" data-track-index="59" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="z-index:59;left:${Math.round(ev.x - 52)}px;top:${Math.round(ev.y - 52)}px;border-color:${rColor};box-shadow:0 0 32px ${rColor}"></div>`,
        );
        tl.push(`tl.to("#touch-hand", { x: ${ev.x}, y: ${ev.y}, opacity: 1, scale: ${pressScale}, rotation: ${pressRot}, duration: 0.1, ease: "power2.out" }, ${fixed(t)});`);
        tl.push(`tl.set("#${rid}", { scale: 0.9, opacity: 0.85 }, ${fixed(t)});`);
        for (let r = 0; r < ringCount; r++) {
          const rs = t + r * (d / ringCount);
          const rd = d / ringCount;
          tl.push(`tl.fromTo("#${rid}", { scale: 0.78, opacity: 0.92 }, { scale: 1.95, opacity: 0.18, duration: ${fixed(rd)}, ease: "sine.inOut" }, ${fixed(rs)});`);
        }
        tl.push(`tl.to("#touch-hand", { scale: 1, rotation: 0, duration: 0.14, ease: "back.out(2)" }, ${fixed(Math.min(endStart - 0.05, t + d))});`);
        if (!next || next.atSec - (t + d) > 0.35) {
          tl.push(`tl.to("#touch-hand", { opacity: 0, duration: 0.16, ease: "power2.in" }, ${fixed(Math.min(endStart - 0.04, t + d + 0.08))});`);
        }
      } else if (ev.action === "hide") {
        tl.push(`tl.to("#touch-hand", { opacity: 0, duration: 0.16, ease: "power2.in" }, ${fixed(t)});`);
      }
    }
  }

  // Diegetic studio overlays (header, pill, stamp, meter).
  const overlays = manifest.overlays ?? [];
  for (let i = 0; i < overlays.length; i++) {
    const o = overlays[i];
    if (o.kind === "header") {
      if (!safeFrame) needsTopShade = true;
      const start = clamp(o.startSec ?? 0, 0, Math.max(0, endStart - 0.2));
      const dur = clamp(o.dur ?? (endStart - start), 0.2, endStart - start);
      const id = `ov-header-${i}`;
      const bg = o.bg ?? "rgba(10,14,22,0.82)";
      const color = o.color ?? "#ffffff";
      hudEls.push(
        `<div id="${id}" class="clip ov-header" data-start="${fixed(start)}" data-duration="${fixed(dur)}" data-track-index="53" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="background:${bg};color:${color}">${captionHtml(o.text)}</div>`,
      );
      tl.push(`tl.set("#${id}", { opacity: 1, y: 0 }, ${fixed(start)});`);
    } else if (o.kind === "pill") {
      const start = clamp(o.atSec, 0, Math.max(0, endStart - 0.15));
      const dur = clamp(o.dur, 0.15, endStart - start);
      const id = `ov-pill-${i}`;
      const bg = o.bg ?? accent;
      const color = o.color ?? contrastTextForHex(bg);
      const px = clamp(o.x, SAFE.left + 4, SAFE.right - 180);
      const py = clamp(o.y, SAFE.top + 4, SAFE.bottom - 70);
      const hasPrevSame = overlays.some((other, j) => {
        if (j === i || other.kind !== "pill") return false;
        const ox = clamp(other.x, SAFE.left + 4, SAFE.right - 180);
        const oy = clamp(other.y, SAFE.top + 4, SAFE.bottom - 70);
        const oEnd = clamp(other.atSec, 0, Math.max(0, endStart - 0.15)) + clamp(other.dur, 0.15, endStart - clamp(other.atSec, 0, Math.max(0, endStart - 0.15)));
        return Math.abs(ox - px) <= 4 && Math.abs(oy - py) <= 4 && Math.abs(oEnd - start) <= 0.06;
      });
      const hasNextSame = overlays.some((other, j) => {
        if (j === i || other.kind !== "pill") return false;
        const ox = clamp(other.x, SAFE.left + 4, SAFE.right - 180);
        const oy = clamp(other.y, SAFE.top + 4, SAFE.bottom - 70);
        const oStart = clamp(other.atSec, 0, Math.max(0, endStart - 0.15));
        return Math.abs(ox - px) <= 4 && Math.abs(oy - py) <= 4 && Math.abs((start + dur) - oStart) <= 0.06;
      });
      const posCss = o.align === "right"
        ? `right:${Math.round(W - clamp(o.x, SAFE.left + 120, SAFE.right))}px;top:${Math.round(py)}px`
        : `left:${Math.round(px)}px;top:${Math.round(py)}px`;
      hudEls.push(
        `<div id="${id}" class="clip ov-pill" data-start="${fixed(start)}" data-duration="${fixed(dur)}" data-track-index="54" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="${posCss};background:${bg};color:${color}">${escapeHtml(o.text)}</div>`,
      );
      if (start <= 0.05) {
        tl.push(`tl.set("#${id}", { scale: 1, opacity: 1 }, 0);`);
      } else if (hasPrevSame) {
        tl.push(`tl.set("#${id}", { opacity: 1, scale: 1.08 }, ${fixed(start)});`);
        tl.push(`tl.to("#${id}", { scale: 1, duration: 0.10, ease: "power2.out" }, ${fixed(start)});`);
      } else {
        tl.push(`tl.fromTo("#${id}", { scale: 0.85, opacity: 0.7 }, { scale: 1, opacity: 1, duration: 0.08, ease: "power2.out" }, ${fixed(start)});`);
      }
      if (hasNextSame) {
        tl.push(`tl.set("#${id}", { opacity: 0 }, ${fixed(start + dur)});`);
      } else {
        tl.push(`tl.to("#${id}", { opacity: 0, duration: 0.06, ease: "power2.in" }, ${fixed(Math.max(start + 0.06, start + dur - 0.06))});`);
      }
    } else if (o.kind === "stamp") {
      const start = clamp(o.atSec, 0, Math.max(0, endStart - 0.15));
      const dur = clamp(o.dur, 0.15, endStart - start);
      const id = `ov-stamp-${i}`;
      const style = o.style ?? "fail";
      const color = style === "fail" ? "#ff4d5a" : style === "danger" ? "#fb923c" : style === "win" ? "#34d399" : "#fbbf24";
      const stampGlow = style === "fail" ? "rgba(239,68,68,0.65)" : style === "danger" ? "rgba(249,115,22,0.6)" : style === "win" ? "rgba(16,185,129,0.6)" : "rgba(251,191,36,0.6)";
      const sy = clamp(o.y ?? (safeFrame ? 730 : 640), SAFE.top + 40, SAFE.bottom - 140);
      hudEls.push(
        `<div id="${id}" class="clip ov-stamp" data-start="${fixed(start)}" data-duration="${fixed(dur)}" data-track-index="56" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="top:${Math.round(sy)}px;color:${color};text-shadow:${outlineShadow(4, "#000000", `0 10px 0 rgba(0,0,0,0.92), 0 0 42px ${stampGlow}`)}">${escapeHtml(o.text)}</div>`,
      );
      tl.push(`tl.fromTo("#${id}", { scale: 0.25, opacity: 0, rotation: -14 }, { scale: 1.0, opacity: 1, rotation: -6, duration: 0.24, ease: "back.out(2.2)" }, ${fixed(start)});`);
      tl.push(`tl.to("#${id}", { scale: 0.9, opacity: 0, duration: 0.16, ease: "power2.in" }, ${fixed(Math.max(start + 0.18, start + dur - 0.16))});`);

      if (o.flash ?? (style === "fail" || style === "danger")) {
        const fid = `flash-${i}`;
        const fDur = Math.min(dur, 0.52);
        hudEls.push(
          `<div id="${fid}" class="clip vignette-flash" data-start="${fixed(start)}" data-duration="${fixed(fDur)}" data-track-index="46" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="box-shadow:inset 0 0 210px 58px ${stampGlow}"></div>`,
        );
        tl.push(`tl.fromTo("#${fid}", { opacity: 0.95 }, { opacity: 0, duration: ${fixed(fDur)}, ease: "power2.out" }, ${fixed(start)});`);
      }
      if (o.shake ?? (style === "fail" || style === "danger")) {
        emitShake(tl, start, Math.min(0.42, dur), style === "fail" ? 22 : 14, endStart);
      }
    } else if (o.kind === "meter") {
      const start = clamp(o.atSec, 0, Math.max(0, endStart - 0.2));
      const dur = clamp(o.dur, 0.2, endStart - start);
      const id = `ov-meter-${i}`;
      const fillId = `ov-meter-fill-${i}`;
      const my = clamp(o.y ?? defaultMeterY(safeFrame), SAFE.top + 8, SAFE.bottom - 90);
      const cFrom = o.colorFrom ?? "#34d399";
      const cTo = o.colorTo ?? "#ef4444";
      const hasPrevMeter = overlays.some((other, j) => {
        if (j === i || other.kind !== "meter") return false;
        const oy = clamp(other.y ?? defaultMeterY(safeFrame), SAFE.top + 8, SAFE.bottom - 90);
        const oStart = clamp(other.atSec, 0, Math.max(0, endStart - 0.2));
        const oEnd = oStart + clamp(other.dur, 0.2, endStart - oStart);
        return Math.abs(oy - my) <= 6 && Math.abs(oEnd - start) <= 0.06;
      });
      const hasNextMeter = overlays.some((other, j) => {
        if (j === i || other.kind !== "meter") return false;
        const oy = clamp(other.y ?? defaultMeterY(safeFrame), SAFE.top + 8, SAFE.bottom - 90);
        const oStart = clamp(other.atSec, 0, Math.max(0, endStart - 0.2));
        return Math.abs(oy - my) <= 6 && Math.abs((start + dur) - oStart) <= 0.06;
      });
      const labelHtml = o.label?.trim() ? `<div class="meter-label">${escapeHtml(o.label)}</div>` : "";
      hudEls.push(
        `<div id="${id}" class="clip ov-meter" data-start="${fixed(start)}" data-duration="${fixed(dur)}" data-track-index="55" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="top:${Math.round(my)}px">
          ${labelHtml}
          <div class="meter-track"><div id="${fillId}" class="meter-fill" style="background:${cFrom}"></div></div>
        </div>`,
      );
      if (start <= 0.05) {
        tl.push(`tl.set("#${id}", { opacity: 1, y: 0 }, 0);`);
        tl.push(`tl.set("#${fillId}", { scaleX: ${fixed(clamp(o.fromPct, 0, 100) / 100)}, backgroundColor: "${cFrom}" }, 0);`);
      } else if (hasPrevMeter) {
        tl.push(`tl.set("#${id}", { opacity: 1, y: 0 }, ${fixed(start)});`);
        tl.push(`tl.set("#${fillId}", { scaleX: ${fixed(clamp(o.fromPct, 0, 100) / 100)}, backgroundColor: "${cFrom}" }, ${fixed(start)});`);
      } else {
        tl.push(`tl.fromTo("#${id}", { opacity: 0.7, y: -6 }, { opacity: 1, y: 0, duration: 0.08, ease: "power2.out" }, ${fixed(start)});`);
      }
      tl.push(
        `tl.fromTo("#${fillId}", { scaleX: ${fixed(clamp(o.fromPct, 0, 100) / 100)}, backgroundColor: "${cFrom}" }, { scaleX: ${fixed(clamp(o.toPct, 0, 100) / 100)}, backgroundColor: "${cTo}", duration: ${fixed(Math.max(0.15, dur - 0.1))}, ease: "power1.inOut" }, ${fixed(start + (hasPrevMeter ? 0 : 0.03))});`,
      );
      if (hasNextMeter) {
        tl.push(`tl.set("#${id}", { opacity: 0 }, ${fixed(start + dur)});`);
      } else {
        tl.push(`tl.to("#${id}", { opacity: 0, duration: 0.08, ease: "power2.in" }, ${fixed(Math.max(start + 0.08, start + dur - 0.08))});`);
      }
    }
  }

  // Pulsing world-space target / build-pad beacons (optional light pillar).
  const beacons = manifest.beacons ?? [];
  for (let i = 0; i < beacons.length; i++) {
    const b = beacons[i];
    const start = clamp(b.atSec, 0, Math.max(0, endStart - 0.15));
    const dur = clamp(b.dur, 0.2, endStart - start);
    const radius = b.radiusPx ?? 64;
    const size = radius * 2;
    const color = b.color ?? accent;
    const id = `ov-beacon-${i}`;
    const ringId = `ov-beacon-ring-${i}`;
    const pillarHtml = b.pillar
      ? `<div class="beacon-pillar" style="background:linear-gradient(180deg, rgba(255,255,255,0) 0%, ${color} 85%, #ffffff 100%);width:${Math.round(radius * 0.9)}px;margin-left:-${Math.round(radius * 0.45)}px"></div>`
      : "";
    hudEls.push(
      `<div id="${id}" class="clip ov-beacon" data-start="${fixed(start)}" data-duration="${fixed(dur)}" data-track-index="48" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="left:${Math.round(b.x - radius)}px;top:${Math.round(b.y - radius)}px;width:${size}px;height:${size}px">
        ${pillarHtml}
        <div class="beacon-core" style="border-color:${color};box-shadow:0 0 28px ${color},inset 0 0 18px ${color}"></div>
        <div id="${ringId}" class="beacon-ring" style="border-color:${color};box-shadow:0 0 24px ${color}"></div>
      </div>`,
    );
    tl.push(`tl.fromTo("#${id}", { opacity: 0, scale: 0.72 }, { opacity: 1, scale: 1, duration: 0.2, ease: "back.out(1.6)" }, ${fixed(start)});`);
    tl.push(`tl.to("#${id}", { opacity: 0, scale: 0.85, duration: 0.16, ease: "power2.in" }, ${fixed(Math.max(start + 0.16, start + dur - 0.16))});`);
    let bt = start;
    while (bt + 0.35 < start + dur) {
      const bd = Math.min(0.8, start + dur - bt);
      tl.push(`tl.fromTo("#${ringId}", { scale: 0.88, opacity: 0.92 }, { scale: 1.85, opacity: 0, duration: ${fixed(bd)}, ease: "power2.out", immediateRender: false }, ${fixed(bt)});`);
      bt += 0.82;
    }
  }

  // Native mobile beveled card / ability dock bar (e.g. Frost/Flame tower cards).
  if (manifest.dock && manifest.dock.cards.length > 0) {
    const dk = manifest.dock;
    const dStart = clamp(dk.atSec ?? 0, 0, Math.max(0, endStart - 0.2));
    const dDur = clamp(dk.dur ?? (endStart - dStart), 0.2, endStart - dStart);
    const dy = clamp(dk.y ?? 1090, SAFE.top + 40, SAFE.bottom - 120);
    const cardHtmls: string[] = [];
    for (let i = 0; i < dk.cards.length; i++) {
      const c = dk.cards[i];
      const cid = `dock-card-${i}`;
      const cc = c.color ?? accent;
      const costHtml = c.cost?.trim()
        ? `<div class="dock-cost">${escapeHtml(c.cost)}</div>`
        : "";
      cardHtmls.push(
        `<div id="${cid}" class="dock-card" style="border-color:${cc};background:linear-gradient(180deg, ${cc} 0%, rgba(12,18,28,0.92) 85%);color:#fff;box-shadow:inset 0 3px 0 rgba(255,255,255,0.45),0 10px 24px rgba(0,0,0,0.65)">
          <div class="dock-label">${escapeHtml(c.label)}</div>
          ${costHtml}
        </div>`,
      );
      if (c.activeAtSec !== undefined) {
        const at = clamp(c.activeAtSec, dStart, Math.max(dStart, dStart + dDur - 0.1));
        tl.push(`tl.to("#${cid}", { scale: 1.12, y: -12, duration: 0.16, ease: "back.out(1.8)" }, ${fixed(at)});`);
      }
      if (c.spentAtSec !== undefined) {
        const st = clamp(c.spentAtSec, dStart, Math.max(dStart, dStart + dDur - 0.1));
        tl.push(`tl.to("#${cid}", { scale: 0.96, y: 0, opacity: 0.62, duration: 0.18, ease: "power2.out" }, ${fixed(st)});`);
      }
    }
    hudEls.push(
      `<div id="ui-dock" class="clip ui-dock" data-start="${fixed(dStart)}" data-duration="${fixed(dDur)}" data-track-index="54" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="top:${Math.round(dy)}px">${cardHtmls.join("")}</div>`,
    );
    if (dStart <= 0.05) {
      tl.push(`tl.set("#ui-dock", { opacity: 1, y: 0 }, 0);`);
    } else {
      tl.push(`tl.fromTo("#ui-dock", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" }, ${fixed(dStart)});`);
    }
    tl.push(`tl.to("#ui-dock", { opacity: 0, y: 16, duration: 0.16, ease: "power2.in" }, ${fixed(Math.max(dStart + 0.16, dStart + dDur - 0.16))});`);
  }

  // Diegetic world-space pop callouts (+100, COMBO!, FREEZE!, -40g).
  const callouts = manifest.callouts ?? [];
  for (let i = 0; i < callouts.length; i++) {
    const c = callouts[i];
    const start = clamp(c.atSec, 0, Math.max(0, endStart - 0.15));
    const dur = clamp(c.dur ?? 0.95, 0.2, endStart - start);
    const id = `ov-callout-${i}`;
    const cx = clamp(c.x, 96, 800);
    const cy = clamp(c.y, 260, 1180);
    const rise = c.risePx ?? 64;
    const peakScale = c.scale ?? 1.08;
    const color = c.color ?? "#fde047";
    const bgStyle = c.bg ? `background:${c.bg};padding:6px 18px;border-radius:999px;border:2px solid rgba(255,255,255,0.28);box-shadow:0 8px 22px rgba(0,0,0,0.52);` : "";
    const pillCls = c.bg ? " ov-callout-pill" : "";
    const displayCls = !c.bg && manifest.calloutStyle === "display" ? " ov-callout-display" : "";
    hudEls.push(
      `<div id="${id}" class="clip ov-callout${pillCls}${displayCls}" data-start="${fixed(start)}" data-duration="${fixed(dur)}" data-track-index="55" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="left:${Math.round(cx)}px;top:${Math.round(cy)}px;color:${color};${bgStyle}">${escapeHtml(c.text)}</div>`,
    );
    const holdDur = Math.max(0.1, dur - 0.16);
    tl.push(`tl.fromTo("#${id}", { scale: 0.65, opacity: 0.85, y: 0 }, { scale: ${peakScale}, opacity: 1, y: -${Math.round(rise * 0.35)}, duration: 0.09, ease: "back.out(2.0)" }, ${fixed(start)});`);
    tl.push(`tl.to("#${id}", { scale: 1.0, y: -${Math.round(rise * 0.78)}, duration: ${fixed(holdDur)}, ease: "power1.out" }, ${fixed(start + 0.09)});`);
    tl.push(`tl.to("#${id}", { opacity: 0, y: -${Math.round(rise)}, scale: 0.94, duration: 0.07, ease: "power2.in" }, ${fixed(Math.max(start + 0.09, start + dur - 0.07))});`);
  }

  const subtitleStyle = manifest.subtitleStyle ?? "clean";
  const subs = manifest.subtitles ?? [];
  for (let i = 0; i < subs.length; i++) {
    const sub = subs[i];
    const start = clamp(sub.startSec, 0, Math.max(0, endStart - 0.15));
    const end = clamp(sub.endSec, start + 0.15, endStart);
    const id = `sub-${i}`;
    const sy = clamp(sub.y ?? 1070, SAFE.top + 12, SAFE.bottom - 110);
    const hasPrevSub = subs.some((other, j) => {
      if (j === i) return false;
      const oStart = clamp(other.startSec, 0, Math.max(0, endStart - 0.15));
      const oEnd = clamp(other.endSec, oStart + 0.15, endStart);
      return Math.abs(oEnd - start) <= 0.06;
    });
    const hasNextSub = subs.some((other, j) => {
      if (j === i) return false;
      const oStart = clamp(other.startSec, 0, Math.max(0, endStart - 0.15));
      return Math.abs(end - oStart) <= 0.06;
    });
    hudEls.push(
      `<div id="${id}" class="clip vo-sub ${subtitleStyle === "pill" ? "vo-sub-pill" : "vo-sub-clean"}" data-start="${fixed(start)}" data-duration="${fixed(end - start)}" data-track-index="57" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="top:${Math.round(sy)}px">${captionHtml(sub.text)}</div>`,
    );
    if (start <= 0.05) {
      tl.push(`tl.set("#${id}", { opacity: 1, y: 0, scale: 1 }, 0);`);
    } else if (hasPrevSub) {
      tl.push(`tl.set("#${id}", { opacity: 1, y: 0, scale: 0.96 }, ${fixed(start)});`);
      tl.push(`tl.to("#${id}", { scale: 1, duration: 0.05, ease: "power2.out" }, ${fixed(start)});`);
    } else {
      tl.push(`tl.fromTo("#${id}", { opacity: 0.72, y: 6, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.08, ease: "power2.out" }, ${fixed(start)});`);
    }
    if (hasNextSub) {
      tl.push(`tl.set("#${id}", { opacity: 0 }, ${fixed(end)});`);
    } else {
      tl.push(`tl.to("#${id}", { opacity: 0, scale: 0.97, duration: 0.07, ease: "power2.in" }, ${fixed(Math.max(start + 0.07, end - 0.07))});`);
    }
  }

  // Alive breathing end-card inside shared safe box (y: 270..1248), bright live blurred backdrop + outer-flank bokeh particles + flash cut + #cta-ring.
  const endTransition = manifest.endTransition ?? "flash";
  const endFrom = endTransition === "flash" ? Math.max(0, endStart - 0.12) : Math.max(0, endStart - CROSSFADE / 2);
  const endDur = total - endFrom;
  if (endTransition === "flash") {
    tl.push(`tl.to("#stage-wrap", { scale: 1.07, opacity: 0, duration: 0.16, ease: "power2.in" }, ${fixed(Math.max(0, endStart - 0.14))});`);
    if (endBgRel) {
      tl.push(`tl.fromTo("#end-bg", { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.18, ease: "power2.out" }, ${fixed(Math.max(0, endStart - 0.04))});`);
    }
    tl.push(`tl.fromTo("#end", { opacity: 0, scale: 1.05 }, { opacity: ${endBgRel ? 0.36 : 1}, scale: 1, duration: 0.18, ease: "power2.out" }, ${fixed(Math.max(0, endStart - 0.04))});`);
    tl.push(`tl.fromTo("#end-flash", { opacity: 0 }, { opacity: 0.42, duration: 0.06, ease: "power2.in" }, ${fixed(Math.max(0, endStart - 0.08))});`);
    tl.push(`tl.to("#end-flash", { opacity: 0, duration: 0.12, ease: "power2.out" }, ${fixed(endStart)});`);
  } else {
    if (endBgRel) {
      tl.push(`tl.fromTo("#end-bg", { opacity: 0 }, { opacity: 1, duration: 0.20, ease: "sine.inOut" }, ${fixed(endFrom)});`);
    }
    tl.push(`tl.fromTo("#end", { opacity: 0 }, { opacity: ${endBgRel ? 0.36 : 1}, duration: 0.20, ease: "sine.inOut" }, ${fixed(endFrom)});`);
  }
  const particleEls: string[] = [];
  const particleSeeds = [
    { left: 48, top: 1120, size: 16, delay: 0.0, alpha: 0.68, rise: 360 },
    { left: 82, top: 960, size: 12, delay: 0.25, alpha: 0.6, rise: 320 },
    { left: 36, top: 760, size: 18, delay: 0.1, alpha: 0.48, rise: 350 },
    { left: 96, top: 640, size: 12, delay: 0.45, alpha: 0.66, rise: 310 },
    { left: 64, top: 460, size: 14, delay: 0.15, alpha: 0.56, rise: 280 },
    { left: 102, top: 1220, size: 16, delay: 0.35, alpha: 0.54, rise: 290 },
    { left: 904, top: 1190, size: 16, delay: 0.05, alpha: 0.54, rise: 380 },
    { left: 944, top: 980, size: 14, delay: 0.5, alpha: 0.66, rise: 350 },
    { left: 912, top: 760, size: 18, delay: 0.2, alpha: 0.58, rise: 350 },
    { left: 970, top: 610, size: 14, delay: 0.3, alpha: 0.55, rise: 300 },
    { left: 924, top: 440, size: 16, delay: 0.4, alpha: 0.56, rise: 290 },
    { left: 992, top: 1080, size: 12, delay: 0.0, alpha: 0.64, rise: 330 },
    { left: 160, top: 1380, size: 14, delay: 0.15, alpha: 0.38, rise: 280 },
    { left: 360, top: 1560, size: 18, delay: 0.35, alpha: 0.42, rise: 320 },
    { left: 540, top: 1680, size: 12, delay: 0.1, alpha: 0.34, rise: 260 },
    { left: 720, top: 1520, size: 16, delay: 0.45, alpha: 0.4, rise: 300 },
    { left: 860, top: 1640, size: 14, delay: 0.25, alpha: 0.36, rise: 290 },
    { left: 260, top: 1440, size: 16, delay: 0.05, alpha: 0.46, rise: 340 },
  ];
  for (let i = 0; i < particleSeeds.length; i++) {
    const ps = particleSeeds[i];
    const pid = `end-p-${i}`;
    const pStart = endFrom + ps.delay * 0.5;
    const pDur = Math.max(0.6, total - pStart);
    const pBg = i % 2 === 0 ? accent : "#ffffff";
    particleEls.push(
      `<div id="${pid}" class="clip end-particle" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="72" data-layout-allow-overlap="true" style="left:${ps.left}px;top:${ps.top}px;width:${ps.size}px;height:${ps.size}px;background:${pBg};box-shadow:0 0 ${ps.size * 2}px ${pBg};opacity:0"></div>`,
    );
    tl.push(`tl.fromTo("#${pid}", { y: 0, opacity: 0, scale: 0.7 }, { y: -${Math.round(ps.rise * 0.45)}, opacity: ${ps.alpha}, scale: 1.15, duration: ${fixed(pDur * 0.45)}, ease: "sine.out" }, ${fixed(pStart)});`);
    tl.push(`tl.to("#${pid}", { y: -${ps.rise}, opacity: 0.12, scale: 0.8, duration: ${fixed(pDur * 0.55)}, ease: "sine.in" }, ${fixed(pStart + pDur * 0.45)});`);
  }
  const endParticlesEl = `<div id="end-particles" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="72" data-layout-allow-overlap="true">${particleEls.join("")}</div>`;

  tl.push(`tl.fromTo("#end-halo", { opacity: 0.45, scale: 0.88 }, { opacity: 0.98, scale: 1.2, duration: 0.95, ease: "sine.inOut" }, ${fixed(endStart)});`);
  if (endStart + 1.8 < total + 0.1) {
    tl.push(`tl.to("#end-halo", { opacity: 0.55, scale: 0.9, duration: 0.95, ease: "sine.inOut" }, ${fixed(endStart + 0.95)});`);
  }
  tl.push(`tl.fromTo("#end-ring", { opacity: 0, rotation: 0, scale: 0.9 }, { opacity: 0.88, rotation: 180, scale: 1.08, duration: ${fixed(endDur)}, ease: "none" }, ${fixed(endFrom)});`);
  tl.push(`tl.fromTo("#end-icon", { opacity: 0, scale: 0.78, y: 0, rotation: 0 }, { opacity: 1, scale: 1, y: 0, rotation: 0, duration: 0.32, ease: "back.out(1.6)" }, ${fixed(endStart)});`);
  if (endStart + 0.85 < total) {
    tl.push(`tl.to("#end-icon", { y: -14, rotation: 0, duration: 0.54, ease: "sine.inOut" }, ${fixed(endStart + 0.34)});`);
    tl.push(`tl.to("#end-icon", { y: 0, rotation: 0, duration: 0.54, ease: "sine.inOut" }, ${fixed(endStart + 0.88)});`);
  }
  if (endStart + 1.9 < total) {
    tl.push(`tl.to("#end-icon", { y: -10, rotation: 0, duration: 0.54, ease: "sine.inOut" }, ${fixed(endStart + 1.42)});`);
    tl.push(`tl.to("#end-icon", { y: 0, rotation: 0, duration: 0.5, ease: "sine.inOut" }, ${fixed(endStart + 1.96)});`);
  }
  tl.push(`tl.fromTo("#end-title", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" }, ${fixed(endStart)});`);
  if (manifest.endLine?.trim()) {
    tl.push(`tl.fromTo("#end-line", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" }, ${fixed(endStart)});`);
  }
  let ctaRingEl = "";
  let endCtaTapEl = "";
  if (ctaText.trim()) {
    const showCtaTap = manifest.endCtaTap === true && total - endStart >= 1.4;
    const tapAt = Math.min(total - 0.55, endStart + Math.max(0.25, manifest.endCtaTapOffsetSec ?? 0.92));
    ctaRingEl = `<div id="cta-ring" class="clip" data-start="${fixed(endStart)}" data-duration="${fixed(Math.max(0.2, total - endStart))}" data-track-index="76" data-layout-allow-overlap="true"></div>`;
    tl.push(`tl.set("#cta-ring", { opacity: 0 }, 0);`);
    tl.push(`tl.fromTo("#end-cta", { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: 0.22, ease: "back.out(1.6)" }, ${fixed(endStart)});`);
    let pt = endStart + 0.34;
    let pulseUp = true;
    while (pt + 0.45 <= total + 0.15) {
      const durStep = 0.42;
      if (!showCtaTap || pt + durStep < tapAt - 0.02 || pt > tapAt + 0.32) {
        tl.push(`tl.to("#end-cta", { scale: ${pulseUp ? 1.13 : 0.95}, duration: ${durStep}, ease: "sine.inOut" }, ${fixed(pt)});`);
        if (pulseUp) {
          tl.push(`tl.fromTo("#cta-sheen", { x: -160 }, { x: 480, duration: 0.46, ease: "power2.inOut" }, ${fixed(pt)});`);
        }
      }
      pt += durStep;
      pulseUp = !pulseUp;
    }
    let rt = endStart + 0.28;
    while (rt + 0.4 <= total) {
      tl.push(`tl.fromTo("#cta-ring", { scaleX: 1.0, scaleY: 1.0, opacity: 0.72 }, { scaleX: 1.14, scaleY: 1.32, opacity: 0, duration: 0.82, ease: "power2.out", immediateRender: false }, ${fixed(rt)});`);
      rt += 0.85;
    }
    if (showCtaTap) {
      const tapX = END_CENTER + 196;
      const glideFrom = Math.max(endStart, tapAt - 0.26);
      const tapDur = Math.min(total - glideFrom, 0.72);
      endCtaTapEl = `<div id="end-cta-ripple" class="clip tap-ripple" data-start="${fixed(tapAt)}" data-duration="${fixed(Math.min(total - tapAt, 0.52))}" data-track-index="79" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="z-index:79;left:${Math.round(tapX - 52)}px;top:926px;border-color:#ffffff;box-shadow:0 0 28px ${accent};opacity:0"></div>
      <div id="end-cta-tap" class="clip cursor-dot" data-start="${fixed(glideFrom)}" data-duration="${fixed(tapDur)}" data-track-index="80" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="z-index:80;opacity:0"><div class="touch-dot-inner"></div></div>`;
      tl.push(`tl.set("#end-cta-tap", { x: ${Math.round(tapX + 110)}, y: 1088, opacity: 0, scale: 1 }, ${fixed(glideFrom)});`);
      tl.push(`tl.to("#end-cta-tap", { x: ${tapX}, y: 978, opacity: 1, duration: 0.26, ease: "power2.out" }, ${fixed(glideFrom)});`);
      tl.push(`tl.to("#end-cta-tap", { scale: 0.68, duration: 0.09, ease: "power2.in" }, ${fixed(tapAt)});`);
      tl.push(`tl.to("#end-cta", { scale: 0.92, duration: 0.09, ease: "power2.in" }, ${fixed(tapAt)});`);
      tl.push(`tl.fromTo("#end-cta-ripple", { scale: 0.3, opacity: 0.95 }, { scale: 2.4, opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, ${fixed(tapAt)});`);
      tl.push(`tl.to("#end-cta-tap", { scale: 1, duration: 0.14, ease: "back.out(2)" }, ${fixed(tapAt + 0.09)});`);
      tl.push(`tl.to("#end-cta", { scale: 1.08, duration: 0.18, ease: "back.out(2)" }, ${fixed(tapAt + 0.09)});`);
      tl.push(`tl.to("#end-cta-tap", { opacity: 0, duration: 0.16, ease: "power2.in" }, ${fixed(Math.min(total - 0.05, tapAt + 0.28))});`);
    }
  }
  const endFlashEl = endTransition === "flash"
    ? `<div id="end-flash" class="clip" data-start="${fixed(Math.max(0, endStart - 0.10))}" data-duration="0.280" data-track-index="79" data-layout-allow-overlap="true" data-layout-allow-occlusion="true"></div>`
    : "";
  if (showStoreBadges) {
    tl.push(`tl.fromTo("#end-badges", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" }, ${fixed(endStart)});`);
  }

  // Collectible reward card reveal (e.g. caught ghost card, unlocked tower card).
  let rewardCardEl = "";
  if (manifest.rewardCard && rewardCardImageName) {
    const rc = manifest.rewardCard;
    const rcStart = clamp(rc.atSec, 0, Math.max(0, endStart - 0.35));
    const rcDur = clamp(rc.dur, 0.35, endStart - rcStart + 0.08);
    const rcAccent = rc.accent ?? accent;
    const rcBadge = rc.badge?.trim()
      ? `<div class="rc-badge" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="background:${rcAccent};color:${contrastTextForHex(rcAccent)}">${escapeHtml(rc.badge)}</div>`
      : "";
    const rcSub = rc.subtitle?.trim() ? `<div class="rc-sub" data-layout-allow-overlap="true" data-layout-allow-occlusion="true">${escapeHtml(rc.subtitle)}</div>` : "";
    const rcStat = rc.stat?.trim() ? `<div class="rc-stat" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" style="border-color:${rcAccent}">${escapeHtml(rc.stat)}</div>` : "";
    rewardCardEl = `<div id="reward-card-bg" class="clip" data-start="${fixed(rcStart)}" data-duration="${fixed(rcDur)}" data-track-index="61" data-layout-allow-overlap="true" data-layout-allow-occlusion="true"></div>
      <div id="reward-card-wrap" class="clip" data-start="${fixed(rcStart)}" data-duration="${fixed(rcDur)}" data-track-index="62" data-layout-allow-overlap="true" data-layout-allow-occlusion="true">
        <div class="rc-aura" style="background:conic-gradient(from 0deg, ${rcAccent}, rgba(255,255,255,0), ${rcAccent}, rgba(255,255,255,0))"></div>
        <div class="rc-card" style="border-color:${rcAccent};box-shadow:0 28px 68px rgba(0,0,0,0.85),0 0 64px ${rcAccent}">
          <div id="rc-sheen" data-layout-allow-overlap="true" data-layout-allow-occlusion="true" data-layout-allow-overflow="true"></div>
          ${rcBadge}
          <img class="rc-img" src="${rewardCardImageName}" alt="" />
          <div class="rc-title" data-layout-allow-overlap="true" data-layout-allow-occlusion="true">${escapeHtml(rc.title)}</div>
          ${rcSub}
          ${rcStat}
        </div>
      </div>`;
    const halfHold = Math.max(0.12, (rcDur - 0.4) / 2);
    tl.push(`tl.fromTo("#reward-card-bg", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "sine.out" }, ${fixed(rcStart)});`);
    tl.push(`tl.to("#reward-card-bg", { opacity: 0, duration: 0.16, ease: "sine.in" }, ${fixed(Math.max(rcStart + 0.2, rcStart + rcDur - 0.16))});`);
    tl.push(`tl.fromTo("#reward-card-wrap", { opacity: 0, scale: 0.42, y: 26, rotation: 0 }, { opacity: 1, scale: 1.04, y: 0, rotation: 0, duration: 0.24, ease: "back.out(1.8)" }, ${fixed(rcStart)});`);
    tl.push(`tl.to("#reward-card-wrap", { scale: 1.02, y: -16, rotation: -2.2, duration: ${fixed(halfHold)}, ease: "sine.inOut" }, ${fixed(rcStart + 0.24)});`);
    tl.push(`tl.to("#reward-card-wrap", { scale: 0.99, y: -6, rotation: 2.0, duration: ${fixed(halfHold)}, ease: "sine.inOut" }, ${fixed(rcStart + 0.24 + halfHold)});`);
    tl.push(`tl.fromTo("#rc-sheen", { x: -240 }, { x: 640, duration: ${fixed(Math.max(0.36, rcDur * 0.42))}, ease: "power2.inOut" }, ${fixed(rcStart + 0.14)});`);
    tl.push(`tl.fromTo("#rc-sheen", { x: -240 }, { x: 640, duration: ${fixed(Math.max(0.36, rcDur * 0.42))}, ease: "power2.inOut", immediateRender: false }, ${fixed(rcStart + rcDur * 0.5)});`);
    if (rc.stat?.trim() && rcDur >= 0.65) {
      tl.push(`tl.fromTo(".rc-stat", { scale: 0.45, opacity: 0 }, { scale: 1.12, opacity: 1, duration: 0.22, ease: "back.out(2.2)" }, ${fixed(rcStart + 0.22)});`);
      tl.push(`tl.to(".rc-stat", { scale: 1.0, duration: 0.14, ease: "power2.out" }, ${fixed(rcStart + 0.44)});`);
    }
    tl.push(`tl.fromTo(".rc-aura", { rotation: 0 }, { rotation: 240, duration: ${fixed(rcDur)}, ease: "none" }, ${fixed(rcStart)});`);
    tl.push(`tl.to("#reward-card-wrap", { opacity: 0, scale: 0.94, duration: 0.16, ease: "power2.in" }, ${fixed(Math.max(rcStart + 0.2, rcStart + rcDur - 0.16))});`);
  }

  const endBgEl = endBgRel
    ? `<video id="end-bg" class="clip" src="${endBgRel}" muted playsinline data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="70" data-layout-allow-overlap="true"></video>`
    : "";
  const iosBadgeHtml = `<div class="store-badge"><svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.68-.83 1.15-1.99 1.02-3.15-.99.04-2.19.66-2.9 1.49-.63.73-1.19 1.91-1.04 3.04 1.1.09 2.23-.56 2.92-1.38"/></svg><div class="sb-text"><span class="sb-top">Download on the</span><span class="sb-main">App Store</span></div></div>`;
  const playBadgeHtml = `<div class="store-badge"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M4.5 3.2v17.6c0 .8.9 1.3 1.6.9l14.6-8.8c.7-.4.7-1.4 0-1.8L6.1 2.3c-.7-.4-1.6.1-1.6.9z"/></svg><div class="sb-text"><span class="sb-top">GET IT ON</span><span class="sb-main">Google Play</span></div></div>`;
  const badgeItems = badgeMode === "ios" ? iosBadgeHtml : badgeMode === "android" ? playBadgeHtml : `${iosBadgeHtml}\n        ${playBadgeHtml}`;
  const endBadgesEl = showStoreBadges
    ? `<div id="end-badges" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="78" data-layout-allow-overlap="true">
        ${badgeItems}
      </div>`
    : "";

  const shadeEl = needsTopShade
    ? `<div id="shade" class="clip" data-start="0" data-duration="${fixed(endStart + CROSSFADE / 2)}" data-track-index="45" data-layout-allow-overlap="true" data-layout-allow-occlusion="true"></div>`
    : "";
  const endLineEl = manifest.endLine?.trim()
    ? `<div id="end-line" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="76">${escapeHtml(manifest.endLine)}</div>`
    : "";
  const endCtaEl = ctaText.trim()
    ? `<div id="end-cta" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="77"><span id="cta-sheen"></span><span style="position:relative;z-index:2">${escapeHtml(ctaText)}</span></div>`
    : "";

  const stageCss = safeFrame
    ? `position: absolute; left: ${SAFE_BOX.left}px; top: ${SAFE_BOX.top}px; width: ${SAFE_BOX.size}px; height: ${SAFE_BOX.size}px; border-radius: 36px; overflow: hidden; border: 3px solid rgba(255,255,255,0.22); box-shadow: 0 24px 64px rgba(0,0,0,0.75), 0 0 42px ${glow}; z-index: 2;`
    : `position: absolute; inset: 0; width: ${W}px; height: ${H}px; z-index: 1;`;
  const wrapOrigin = safeFrame ? `${Math.round(SAFE_BOX.left + SAFE_BOX.size / 2)}px ${Math.round(SAFE_BOX.top + SAFE_BOX.size / 2)}px` : `${FULL_CENTER}px ${H / 2}px`;
  const meterLeft = safeFrame ? SAFE_BOX.left : 160;
  const meterWidth = safeFrame ? SAFE_BOX.size : 760;
  const stampLeft = safeFrame ? SAFE_BOX.left : 160;
  const stampWidth = safeFrame ? SAFE_BOX.size : 760;

  return `<!doctype html>
<html lang="${escapeHtml(lang)}" dir="${dir}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      ${fontCss}
      :root { --accent: ${accent}; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
      body { color: #fff; -webkit-font-smoothing: antialiased; font-synthesis: none; font-family: ${sansStack}; }
      #bg-stage { position: absolute; inset: 0; width: ${W}px; height: ${H}px; z-index: 0; overflow: hidden; }
      .bg-video { position: absolute; inset: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
      #stage-wrap { position: absolute; inset: 0; width: ${W}px; height: ${H}px; z-index: 2; transform-origin: ${wrapOrigin}; will-change: transform; }
      #stage { ${stageCss} }
      #touch-layer { position: absolute; inset: 0; width: ${W}px; height: ${H}px; z-index: 60; pointer-events: none; }
      .shot { position: absolute; left: 0; object-fit: cover; background: #000; }
      .split-shot { position: absolute; inset: 0; width: ${stageW}px; height: ${stageH}px; overflow: hidden; background: #000; }
      .pane { position: absolute; object-fit: cover; }
      .split-div { position: absolute; z-index: 4; box-shadow: 0 0 18px rgba(0,0,0,0.85); }
      .split-label { position: absolute; z-index: 5; padding: 10px 26px; border-radius: 999px; font-size: 34px; font-weight: 900; letter-spacing: 0.04em; text-transform: uppercase; box-shadow: 0 8px 24px rgba(0,0,0,0.65); }
      .cursor-hand { position: absolute; left: -26px; top: -9px; width: 104px; height: 121px; pointer-events: none; transform-origin: 26px 9px; filter: drop-shadow(0 0 14px ${glow}) drop-shadow(0 8px 16px rgba(0,0,0,0.5)); }
      .cursor-dot { position: absolute; left: -32px; top: -32px; width: 64px; height: 64px; pointer-events: none; transform-origin: 32px 32px; }
      .touch-dot-inner { width: 64px; height: 64px; border-radius: 999px; background: radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.72) 48%, rgba(255,255,255,0.22) 72%, rgba(255,255,255,0) 100%); border: 5px solid #ffffff; box-shadow: 0 0 0 4px var(--accent), 0 0 32px ${glow}, 0 8px 20px rgba(0,0,0,0.62); }
      .tap-ripple { position: absolute; width: 104px; height: 104px; border-radius: 999px; border: 7px solid var(--accent); pointer-events: none; }
      #shade { position: absolute; inset: 0; z-index: 45; pointer-events: none;
        background: linear-gradient(180deg, rgba(4,6,8,0.82) 0px, rgba(4,6,8,0.52) 290px, rgba(4,6,8,0.14) 500px, rgba(4,6,8,0) 640px); }
      .vignette-flash { position: absolute; inset: 0; z-index: 46; pointer-events: none; opacity: 0; }
      .caption { position: absolute; left: ${SAFE.left + 15}px; width: ${SAFE_W - 30}px; top: ${SAFE.top + 20}px; z-index: 50; text-align: center; text-wrap: balance;
        font-family: ${captionStack}; font-size: 84px; font-weight: ${captionFontFileName ? 700 : 800}; font-synthesis: none; line-height: 1.08; letter-spacing: -0.015em;
        text-shadow: 0 4px 18px rgba(0,0,0,0.92), 0 1px 4px rgba(0,0,0,0.95), 0 0 28px ${glow}; }
      .ov-header { position: absolute; left: ${SAFE.left + 20}px; width: ${SAFE_W - 40}px; top: ${SAFE.top + 14}px; z-index: 53;
        padding: 14px 30px; border-radius: 999px; border: 2px solid rgba(255,255,255,0.22); text-align: center; text-wrap: balance;
        font-family: ${captionStack}; font-size: 42px; font-weight: ${captionFontFileName ? 700 : 800}; font-synthesis: none; line-height: 1.15; box-shadow: 0 10px 30px rgba(0,0,0,0.55); }
      .ov-pill { position: absolute; z-index: 54; padding: 11px 30px; border-radius: 999px; border: 2.5px solid rgba(255,255,255,0.45);
        font-size: 34px; font-weight: 900; letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap;
        box-shadow: inset 0 3px 0 rgba(255,255,255,0.42), inset 0 -4px 0 rgba(0,0,0,0.28), 0 10px 28px rgba(0,0,0,0.65); }
      .ov-stamp { position: absolute; left: ${stampLeft}px; width: ${stampWidth}px; z-index: 56; text-align: center; white-space: nowrap;
        display: flex; align-items: center; justify-content: center;
        padding: 14px 42px; border-radius: 28px; border: 3px solid #fbbf24;
        background: linear-gradient(180deg, rgba(14,20,38,0.94) 0%, rgba(7,10,20,0.97) 100%);
        box-shadow: 0 14px 36px rgba(0,0,0,0.72), 0 0 34px ${glow};
        font-family: ${sansStack}; font-size: 92px; font-weight: 900; font-synthesis: none; letter-spacing: 0.03em; text-transform: uppercase; }
      .ov-beacon { position: absolute; z-index: 48; pointer-events: none; }
      .beacon-core { position: absolute; inset: 0; border-radius: 999px; border: 5px solid var(--accent); opacity: 0.92; }
      .beacon-ring { position: absolute; inset: 0; border-radius: 999px; border: 5px solid var(--accent); opacity: 0; }
      .beacon-pillar { position: absolute; left: 50%; bottom: 50%; height: 420px; border-radius: 999px 999px 0 0; opacity: 0.38; filter: blur(6px); pointer-events: none; }
      .ui-dock { position: absolute; left: 540px; transform: translateX(-50%); width: fit-content; max-width: 776px; z-index: 54; display: flex; align-items: center; justify-content: center; gap: 18px;
        padding: 12px 18px; border-radius: 28px; background: rgba(8,12,20,0.84); border: 2.5px solid rgba(255,255,255,0.28);
        box-shadow: 0 14px 36px rgba(0,0,0,0.72), inset 0 2px 0 rgba(255,255,255,0.2); }
      .dock-card { min-width: 170px; padding: 12px 20px; border-radius: 20px; border: 3px solid var(--accent);
        display: flex; flex-direction: column; align-items: center; gap: 6px; transform-origin: 50% 80%; }
      .dock-label { font-family: ${sansStack}; font-size: 28px; font-weight: 900; letter-spacing: 0.04em; text-transform: uppercase;
        text-shadow: 0 2px 8px rgba(0,0,0,0.85); white-space: nowrap; }
      .dock-cost { padding: 3px 14px; border-radius: 999px; background: rgba(0,0,0,0.72); border: 1.5px solid #fbbf24;
        font-family: ${sansStack}; font-size: 22px; font-weight: 900; color: #fde047; letter-spacing: 0.03em; white-space: nowrap; }
      .ov-callout { position: absolute; z-index: 55; pointer-events: none; white-space: nowrap; transform-origin: 50% 50%;
        font-family: ${sansStack}; font-size: 52px; font-weight: 900; font-synthesis: none; letter-spacing: 0.02em;
        text-shadow: ${outlineShadow(3, "#000000", "0 6px 16px rgba(0,0,0,0.92)")}; }
      .ov-callout-pill { text-shadow: none; }
      .ov-callout-display { font-family: ${titleStack}; font-weight: ${fontFileName ? 400 : 900}; font-synthesis: none; }
      .ov-meter { position: absolute; left: ${meterLeft}px; width: ${meterWidth}px; z-index: 55; }
      .meter-label { display: inline-block; padding: 4px 16px; border-radius: 999px; background: rgba(8,10,18,0.72); border: 1.5px solid rgba(255,255,255,0.22);
        font-size: 26px; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 8px; text-shadow: 0 2px 8px rgba(0,0,0,0.9); }
      .meter-track { width: 100%; height: 30px; border-radius: 999px; background: linear-gradient(180deg, rgba(8,10,18,0.96) 0%, rgba(14,18,28,0.94) 100%);
        border: 3px solid rgba(255,255,255,0.9); overflow: hidden; box-shadow: inset 0 3px 6px rgba(0,0,0,0.6), 0 8px 22px rgba(0,0,0,0.58); }
      .meter-fill { width: 100%; height: 100%; transform-origin: 0% 50%; border-radius: 999px;
        background-image: linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0) 55%); }
      #reward-card-bg { position: absolute; inset: 0; z-index: 61; background: radial-gradient(circle at 50% 42%, rgba(4,8,14,0.48) 0%, rgba(4,8,14,0.78) 100%); pointer-events: none; opacity: 0; }
      #reward-card-wrap { position: absolute; left: 165px; top: 310px; width: 670px; z-index: 62; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; opacity: 0; }
      .rc-aura { position: absolute; left: 50%; top: 50%; width: 620px; height: 620px; margin-left: -310px; margin-top: -310px; border-radius: 999px; filter: blur(28px); opacity: 0.72; pointer-events: none; }
      .rc-card { position: relative; z-index: 2; width: 590px; padding: 30px 28px 28px; border-radius: 36px; border: 3px solid var(--accent); overflow: hidden;
        background: linear-gradient(180deg, rgba(16,24,34,0.95) 0%, rgba(6,10,16,0.97) 100%);
        display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; }
      #rc-sheen { position: absolute; top: 0; left: 0; width: 130px; height: 100%; transform: skewX(-22deg);
        background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.68) 50%, rgba(255,255,255,0) 100%); pointer-events: none; z-index: 4; }
      .rc-badge { padding: 7px 24px; border-radius: 999px; font-size: 26px; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; box-shadow: 0 6px 18px rgba(0,0,0,0.45); }
      .rc-img { width: 340px; height: 340px; border-radius: 24px; object-fit: cover; border: 3px solid rgba(255,255,255,0.28); box-shadow: 0 12px 30px rgba(0,0,0,0.65); }
      .rc-title { font-family: ${titleStack}; font-size: 54px; font-weight: ${fontFileName ? 400 : 900}; font-synthesis: none; line-height: 1.05; color: #fff; text-shadow: 0 4px 16px rgba(0,0,0,0.85); }
      .rc-sub { font-family: ${sansStack}; font-size: 28px; font-weight: 700; color: rgba(255,255,255,0.82); }
      .rc-stat { margin-top: 4px; padding: 10px 24px; border-radius: 999px; border: 2px solid var(--accent); background: rgba(0,0,0,0.58);
        font-family: ${sansStack}; font-size: 24px; font-weight: 900; letter-spacing: 0.03em; color: #fff; white-space: nowrap; }
      .vo-sub { position: absolute; left: 160px; width: 760px; z-index: 57; text-align: center; text-wrap: balance;
        font-family: ${captionStack}; font-weight: ${captionFontFileName ? 700 : 800}; font-synthesis: none; line-height: 1.14; }
      .vo-sub-clean { font-size: 52px; letter-spacing: -0.01em;
        text-shadow: ${outlineShadow(2.5, "#000000", "0 5px 18px rgba(0,0,0,0.94)")}; }
      .vo-sub-pill { padding: 14px 28px; border-radius: 26px; background: linear-gradient(180deg, rgba(14,16,28,0.94) 0%, rgba(6,8,16,0.96) 100%); border: 2.5px solid ${accent};
        font-size: 46px; text-shadow: 0 2px 10px rgba(0,0,0,0.85); box-shadow: 0 12px 32px rgba(0,0,0,0.68), 0 0 18px ${glow}, inset 0 1px 0 rgba(255,255,255,0.22); }
      .hl { color: var(--accent); }
      #end-bg { position: absolute; inset: 0; width: ${W}px; height: ${H}px; object-fit: cover; z-index: 70; opacity: 0; }
      #end { position: absolute; inset: 0; z-index: 71; opacity: 0;
        background: radial-gradient(960px 1180px at 50% 36%, ${bgTop} 0%, ${bgMid} 62%, rgba(0,0,0,0.48) 100%); }
      #end-particles { position: absolute; inset: 0; z-index: 72; pointer-events: none; overflow: hidden; }
      .end-particle { position: absolute; border-radius: 999px; pointer-events: none; }
      #end-halo { position: absolute; z-index: 72; left: ${Math.round(END_CENTER - 280)}px; top: ${endWordmarkFileName ? 156 : 196}px; width: 560px; height: 560px; border-radius: 999px;
        background: radial-gradient(circle, ${glow} 0%, rgba(0,0,0,0) 70%); pointer-events: none; }
      #end-ring { position: absolute; z-index: 72; left: ${Math.round(END_CENTER - 164)}px; top: ${endWordmarkFileName ? 278 : 322}px; width: 328px; height: 328px; border-radius: 78px;
        background: conic-gradient(from 0deg, ${accent}, rgba(255,255,255,0.0), ${accent}, rgba(255,255,255,0.0));
        filter: blur(18px); opacity: 0; pointer-events: none; }
      #end-icon { position: absolute; z-index: 74; left: ${Math.round(END_CENTER - 140)}px; top: ${endWordmarkFileName ? 302 : 346}px; width: 280px; height: 280px; border-radius: 62px;
        background: url("icon.png") center / cover; box-shadow: 0 0 36px ${glow}, 0 16px 36px rgba(0,0,0,0.62); }
      #end-title { position: absolute; z-index: 75; left: 160px; width: 760px; top: ${endWordmarkFileName ? 598 : 644}px; height: ${endWordmarkFileName ? 228 : 148}px;
        display: flex; align-items: center; justify-content: center; text-align: center; white-space: nowrap;
        font-family: ${titleStack}; font-size: 128px; font-weight: ${fontFileName ? 400 : 900}; font-synthesis: none; line-height: 1; color: ${wordmarkColor}; letter-spacing: 0.02em; text-shadow: 0 0 38px ${glow}; }
      #end-line { position: absolute; z-index: 76; left: 160px; width: 760px; top: ${endWordmarkFileName ? 842 : 816}px; text-align: center;
        font-family: ${sansStack}; font-size: 44px; font-weight: 700; line-height: 1.2; color: #ffffff; text-shadow: 0 3px 16px rgba(0,0,0,0.85); }
      #cta-ring { position: absolute; z-index: 76; left: ${Math.round(END_CENTER - 260)}px; width: 520px; top: 924px; height: 108px; border-radius: 999px;
        border: 2px solid rgba(255,255,255,0.42); box-shadow: 0 0 36px ${glow}; pointer-events: none; opacity: 0; }
      #end-cta { position: absolute; z-index: 77; left: ${Math.round(END_CENTER - 260)}px; width: 520px; top: 924px; height: 108px; overflow: hidden;
        border-radius: 999px; display: flex; align-items: center; justify-content: center;
        background: linear-gradient(180deg, ${accent} 0%, ${accent} 100%); color: ${ctaTextColor};
        font-family: ${sansStack}; font-size: 50px; font-weight: 900; letter-spacing: 0.01em;
        box-shadow: inset 0 3px 0 rgba(255,255,255,0.48), inset 0 -4px 0 rgba(0,0,0,0.22), 0 0 44px ${glow}, 0 14px 32px rgba(0,0,0,0.55); }
      #end-flash { position: absolute; inset: 0; z-index: 79; pointer-events: none; opacity: 0;
        background: radial-gradient(circle at 50% 42%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.38) 40%, rgba(255,255,255,0) 76%); }
      #end-badges { position: absolute; z-index: 78; left: 160px; width: 760px; top: 1068px; display: flex; align-items: center; justify-content: center; gap: 20px; opacity: 0; }
      .store-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 248px; gap: 12px; padding: 12px 22px; border-radius: 16px;
        background: #05070b; border: 2px solid rgba(255,255,255,0.78); color: #fff;
        font-family: ${sansStack}; box-shadow: 0 8px 22px rgba(0,0,0,0.52); }
      .sb-text { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.05; }
      .sb-top { font-size: 16px; font-weight: 600; letter-spacing: 0.02em; color: rgba(255,255,255,0.86); }
      .sb-main { font-size: 29px; font-weight: 800; letter-spacing: -0.01em; color: #fff; }
      #cta-sheen { position: absolute; top: 0; left: 0; width: 160px; height: 100%; transform: skewX(-24deg);
        background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.78) 50%, rgba(255,255,255,0) 100%); pointer-events: none; z-index: 1; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${fixed(total)}" data-width="${W}" data-height="${H}">
      <div id="bg" class="clip" data-start="0" data-duration="${fixed(total)}" data-track-index="0" style="position:absolute;inset:0;background:#000"></div>
      <div id="bg-stage">
        ${bgEls.join("\n        ")}
      </div>
      <div id="stage-wrap">
        <div id="stage">
          ${stageEls.join("\n          ")}
        </div>
      </div>
      ${shadeEl}
      ${hudEls.join("\n      ")}
      <div id="touch-layer">
        ${touchEls.join("\n        ")}
      </div>
      ${rewardCardEl}
      ${endBgEl}
      <div id="end" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="71"></div>
      ${endParticlesEl}
      <div id="end-halo" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="72" data-layout-allow-overlap="true"></div>
      <div id="end-ring" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="72" data-layout-allow-overlap="true"></div>
      <div id="end-icon" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="74"></div>
      <div id="end-title" class="clip" data-start="${fixed(endFrom)}" data-duration="${fixed(endDur)}" data-track-index="75">${endWordmarkFileName ? `<img src="${endWordmarkFileName}" alt="${escapeHtml(manifest.title)}" style="max-width:94%;max-height:224px;object-fit:contain;filter:drop-shadow(0 8px 26px rgba(0,0,0,0.65)) drop-shadow(0 0 28px ${glow});" />` : escapeHtml(manifest.title)}</div>
      ${endLineEl}
      ${ctaRingEl}
      ${endCtaEl}
      ${endBadgesEl}
      ${endCtaTapEl}
      ${endFlashEl}
      <audio id="soundtrack" class="clip" src="soundtrack.mp3" data-start="0" data-duration="${fixed(total)}" data-track-index="90" data-volume="1"></audio>
    </div>
    <script>
      for (const el of document.querySelectorAll(".caption")) {
        let size = 84;
        const lh = () => parseFloat(getComputedStyle(el).lineHeight);
        while (size > 52 && (el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().height > lh() * 2 + 2)) {
          size -= 4;
          el.style.fontSize = size + "px";
        }
      }
      for (const el of document.querySelectorAll(".ov-stamp")) {
        let ss = 92;
        while (ss > 48 && el.scrollWidth > el.clientWidth + 1) {
          ss -= 4;
          el.style.fontSize = ss + "px";
        }
      }
      const et = document.getElementById("end-title");
      if (et && !et.querySelector("img")) {
        let es = 128;
        while (es > 60 && et.scrollWidth > et.clientWidth + 1) {
          es -= 4;
          et.style.fontSize = es + "px";
        }
      }
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      ${tl.join("\n      ")}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
}

function parseArgs(argv: string[]) {
  let manifestPath: string | null = null;
  let out: string | null = null;
  let workDir: string | null = null;
  let quality = "standard";
  let dryRun = false;
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run reels_compose.ts MANIFEST.json --out OUT.mp4 [--work-dir DIR] [--quality draft|standard|high] [--dry-run] [--json]");
      process.exit(0);
    } else if (arg === "--out") {
      out = argv[++i] ?? null;
    } else if (arg === "--work-dir") {
      workDir = argv[++i] ?? null;
    } else if (arg === "--quality") {
      quality = argv[++i] ?? "high";
      if (!["draft", "standard", "high"].includes(quality)) throw new Error("--quality must be draft, standard, or high");
    } else if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else if (!manifestPath) {
      manifestPath = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  if (!manifestPath) throw new Error("Expected a MANIFEST.json path");
  if (!out && !dryRun) throw new Error("--out OUT.mp4 is required unless --dry-run is set");
  return { manifestPath, out, workDir, quality, dryRun, json };
}

function main(): number {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }

  if (!existsSync(args.manifestPath)) {
    console.error(`Manifest not found: ${args.manifestPath}`);
    return 2;
  }

  const baseDir = path.dirname(path.resolve(args.manifestPath));
  let manifest: Manifest;
  try {
    manifest = JSON.parse(readFileSync(args.manifestPath, "utf8")) as Manifest;
  } catch (err) {
    console.error(`Invalid JSON manifest: ${err instanceof Error ? err.message : String(err)}`);
    return 2;
  }

  const hasFfmpeg = Boolean(Bun.which("ffmpeg") && Bun.which("ffprobe"));
  if (!args.dryRun && !hasFfmpeg) {
    console.error("ffmpeg and ffprobe are required on PATH");
    return 2;
  }

  const validation = validateManifest(manifest, baseDir, args.dryRun);
  if (validation.errors.length > 0) {
    const report = { pass: false, errors: validation.errors, warnings: validation.warnings };
    if (args.json) console.log(JSON.stringify(report, null, 2));
    else {
      console.error("FAIL: manifest validation");
      for (const e of validation.errors) console.error(`  ERROR: ${e}`);
      for (const w of validation.warnings) console.error(`  WARN:  ${w}`);
    }
    return 1;
  }

  const projDir = args.workDir ? path.resolve(args.workDir) : mkdtempSync(path.join(os.tmpdir(), "hf-reel-"));
  const ownTmp = !args.workDir;
  mkdirSync(path.join(projDir, "shots"), { recursive: true });
  mkdirSync(path.join(projDir, "renders"), { recursive: true });

  const safeFrame = Boolean(manifest.safeFrame);
  const stageW = safeFrame ? SAFE_BOX.size : W;
  const stageH = safeFrame ? SAFE_BOX.size : H;

  try {
    const placed: PlacedShot[] = [];
    let t = 0;
    for (let i = 0; i < manifest.shots.length; i++) {
      const spec = manifest.shots[i];
      const enter = i === 0 ? "cut" : (spec.enter ?? "cut");
      const nextEnter = i < manifest.shots.length - 1 ? (manifest.shots[i + 1].enter ?? "cut") : "crossfade";
      const lead = enter === "crossfade" ? HANDLE : 0;
      const tail = nextEnter !== "cut" ? Math.max(HANDLE, WHIP_DUR + 0.08) : 0;
      const focusY = spec.focusY ?? 0.45;
      const bgRel = safeFrame ? `shots/${String(i).padStart(2, "0")}_bg.mp4` : undefined;

      if (spec.split) {
        const isVert = spec.split.direction === "vertical";
        const pw = isVert ? stageW : stageW / 2;
        const ph = isVert ? stageH / 2 : stageH;
        const firstRel = `shots/${String(i).padStart(2, "0")}_a.mp4`;
        const secondRel = `shots/${String(i).padStart(2, "0")}_b.mp4`;
        if (!args.dryRun) {
          cutClipToFile(
            resolveFrom(baseDir, spec.split.first.src),
            {
              start: spec.split.first.start ?? 0,
              dur: spec.dur,
              speed: spec.split.first.speed ?? 1,
              lead,
              tail,
              crop: spec.split.first.crop,
              targetW: pw,
              targetH: ph,
              fillExact: true,
            },
            path.join(projDir, firstRel),
          );
          cutClipToFile(
            resolveFrom(baseDir, spec.split.second.src),
            {
              start: spec.split.second.start ?? 0,
              dur: spec.dur,
              speed: spec.split.second.speed ?? 1,
              lead,
              tail,
              crop: spec.split.second.crop,
              targetW: pw,
              targetH: ph,
              fillExact: true,
            },
            path.join(projDir, secondRel),
          );
          if (bgRel) buildBlurredBg(path.join(projDir, firstRel), path.join(projDir, bgRel));
        }
        placed.push({ spec, index: i, start: t, lead, tail, bgRel, splitFirstRel: firstRel, splitSecondRel: secondRel, height: stageH, top: 0 });
      } else {
        const shotRel = `shots/${String(i).padStart(2, "0")}.mp4`;
        let height = stageH;
        if (!args.dryRun) {
          const res = cutClipToFile(
            resolveFrom(baseDir, spec.src!),
            {
              start: spec.start ?? 0,
              dur: spec.dur,
              speed: spec.speed ?? 1,
              lead,
              tail,
              crop: spec.crop,
              targetW: stageW,
              targetH: safeFrame ? SAFE_BOX.size : H,
              fillExact: safeFrame,
            },
            path.join(projDir, shotRel),
          );
          height = res.height;
          if (bgRel) buildBlurredBg(path.join(projDir, shotRel), path.join(projDir, bgRel));
        }
        const top = safeFrame ? 0 : Math.round(Math.min(0, Math.max(H - height, SAFE_CY - focusY * height)));
        placed.push({ spec, index: i, start: t, lead, tail, shotRel, bgRel, height, top });
      }
      t += spec.dur;
    }

    const endStart = t;
    const endCardDur = manifest.endCardDur ?? 2.5;
    const total = endStart + endCardDur;

    copyFileSync(resolveFrom(baseDir, manifest.icon), path.join(projDir, "icon.png"));
    let fontFileName: string | null = null;
    if (manifest.font) {
      fontFileName = `brand${path.extname(manifest.font)}`;
      copyFileSync(resolveFrom(baseDir, manifest.font), path.join(projDir, fontFileName));
    }
    let captionFontFileName: string | null = null;
    if (manifest.captionFont) {
      captionFontFileName = `caption-font${path.extname(manifest.captionFont)}`;
      copyFileSync(resolveFrom(baseDir, manifest.captionFont), path.join(projDir, captionFontFileName));
    }
    let rewardCardImageName: string | null = null;
    if (manifest.rewardCard?.image) {
      rewardCardImageName = `reward-card${path.extname(manifest.rewardCard.image)}`;
      copyFileSync(resolveFrom(baseDir, manifest.rewardCard.image), path.join(projDir, rewardCardImageName));
    }
    let endWordmarkFileName: string | null = null;
    if (manifest.endWordmark) {
      endWordmarkFileName = `wordmark${path.extname(manifest.endWordmark)}`;
      copyFileSync(resolveFrom(baseDir, manifest.endWordmark), path.join(projDir, endWordmarkFileName));
    }

    if (!args.dryRun) {
      buildSoundtrack(manifest, baseDir, total, path.join(projDir, "soundtrack.mp3"));
    }

    let endBgRel: string | null = null;
    const lastShot = placed[placed.length - 1];
    const lastSrcRel = lastShot?.shotRel ?? lastShot?.splitFirstRel;
    if (!args.dryRun && lastSrcRel) {
      endBgRel = "shots/end_bg.mp4";
      buildEndBackdrop(path.join(projDir, lastSrcRel), endCardDur + CROSSFADE, path.join(projDir, endBgRel));
    }

    const htmlPath = path.join(projDir, "index.html");
    writeFileSync(htmlPath, buildHtml(manifest, placed, endStart, total, fontFileName, captionFontFileName, endBgRel, rewardCardImageName, endWordmarkFileName), "utf8");

    if (args.dryRun) {
      const report = { pass: true, dryRun: true, projectDir: projDir, html: htmlPath, totalSec: Math.round(total * 1000) / 1000, warnings: validation.warnings, errors: [] };
      if (args.json) console.log(JSON.stringify(report, null, 2));
      else console.log(`DRY RUN OK: wrote ${htmlPath} (${total.toFixed(2)}s)`);
      return 0;
    }

    runSync(["bunx", "--bun", HF_VERSION, "lint"], projDir);
    runSync(["bunx", "--bun", HF_VERSION, "check"], projDir);
    runSync(["bunx", "--bun", HF_VERSION, "render", "--quality", args.quality, "-o", "renders/master.mp4"], projDir);

    const masterMp4 = path.join(projDir, "renders/master.mp4");
    const outAbs = path.resolve(args.out!);
    mkdirSync(path.dirname(outAbs), { recursive: true });

    const ln = measureLoudnorm(masterMp4);
    const inTargetWindow = ln && Number.isFinite(Number(ln.I)) && Number(ln.I) >= -15.2 && Number(ln.I) <= -13.0 && Number(ln.TP) <= -1.0;
    const afArgs = inTargetWindow
      ? []
      : ["-af", ln && Number.isFinite(Number(ln.I)) && Number(ln.I) >= -22
        ? `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${ln.I}:measured_TP=${ln.TP}:measured_LRA=${ln.LRA}:measured_thresh=${ln.thresh}:offset=${ln.offset}:linear=true`
        : "loudnorm=I=-14:TP=-1.5:LRA=11"];
    const vf = `scale=${W}:${H}:force_original_aspect_ratio=increase:in_range=auto:out_range=tv:out_color_matrix=bt709,crop=${W}:${H},fps=${FPS},format=yuv420p`;

    runSync([
      "ffmpeg", "-nostdin", "-v", "error", "-y", "-i", masterMp4,
      "-vf", vf,
      "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "17",
      "-g", String(FPS), "-keyint_min", String(FPS), "-sc_threshold", "0",
      "-pix_fmt", "yuv420p",
      "-color_range", "tv", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
      "-x264-params", "colorprim=bt709:transfer=bt709:colormatrix=bt709:fullrange=off",
      "-video_track_timescale", "15360",
      ...afArgs,
      "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
      "-movflags", "+faststart",
      outAbs,
    ]);

    const finalDur = probeDuration(outAbs);
    const report = { pass: true, out: outAbs, projectDir: projDir, durationSec: Math.round(finalDur * 1000) / 1000, warnings: validation.warnings, errors: [] };
    if (args.json) console.log(JSON.stringify(report, null, 2));
    else console.log(`OK: ${outAbs} (${finalDur.toFixed(2)}s)`);
    return 0;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (args.json) console.log(JSON.stringify({ pass: false, errors: [msg], warnings: validation.warnings }, null, 2));
    else console.error(`ERROR: ${msg}`);
    return 1;
  } finally {
    if (ownTmp && !args.dryRun) rmSync(projDir, { recursive: true, force: true });
  }
}

process.exit(main());
