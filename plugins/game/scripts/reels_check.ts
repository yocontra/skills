#!/usr/bin/env bun
/**
 * Validate an Instagram Reels game ad MP4 and render a safe-zone contact sheet.
 *
 * Checks container specs via ffprobe, faststart box order (moov before mdat),
 * frame-1 visibility (rejects fade-from-black or flat cards), audio presence and
 * A/V duration alignment, and integrated loudness (target -14 LUFS). Optionally
 * writes a contact sheet PNG shaded with Instagram Reels dead zones: top 14%,
 * bottom 35%, left 6%, and right 6%.
 *
 * Usage:
 *   bun run reels_check.ts VIDEO.mp4 [--sheet OUT.png] [--every SEC] [--json]
 *                          [--min-sec 6] [--max-sec 30] [--no-loudness]
 *
 * Exit: 0 pass, 1 check failure(s), 2 bad input or missing dependency.
 */

import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { deflateSync, inflateSync } from "node:zlib";

const SAFE_TOP = 0.14;
const SAFE_BOTTOM = 0.35;
const SAFE_SIDE = 0.06;
const TARGET_ASPECT = 9 / 16;
const LUFS_RE = /^\s*I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/gm;

function parseFps(raw?: string): number | null {
  if (!raw || raw === "0/0") return null;
  if (raw.includes("/")) {
    const [num, den] = raw.split("/", 2);
    const denF = Number(den);
    return denF ? Number(num) / denF : null;
  }
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/** Return true if MP4 moov atom appears before mdat, false if after, null if unknown. */
function checkFaststart(filePath: string): boolean | null {
  let moovOffset: number | null = null;
  let mdatOffset: number | null = null;
  const fileSize = statSync(filePath).size;
  let offset = 0;
  const fd = openSync(filePath, "r");
  const header = Buffer.alloc(16);
  try {
    while (offset + 8 <= fileSize) {
      const read = readSync(fd, header, 0, 8, offset);
      if (read < 8) break;
      let size = header.readUInt32BE(0);
      const boxType = header.toString("ascii", 4, 8);
      if (size === 1) {
        const extRead = readSync(fd, header, 8, 8, offset + 8);
        if (extRead < 8) break;
        const big = header.readBigUInt64BE(8);
        if (big < 16n) break;
        size = Number(big);
      } else if (size === 0) {
        size = fileSize - offset;
      } else if (size < 8) {
        break;
      }
      if (boxType === "moov" && moovOffset === null) moovOffset = offset;
      else if (boxType === "mdat" && mdatOffset === null) mdatOffset = offset;
      offset += size;
    }
  } finally {
    closeSync(fd);
  }
  if (moovOffset === null || mdatOffset === null) return null;
  return moovOffset < mdatOffset;
}

interface ProbeStream {
  codec_type?: string;
  codec_name?: string;
  pix_fmt?: string;
  color_space?: string;
  color_transfer?: string;
  color_primaries?: string;
  color_range?: string;
  bit_rate?: string;
  width?: number;
  height?: number;
  avg_frame_rate?: string;
  r_frame_rate?: string;
  duration?: string;
}

function measureMaxKeyframeGapSec(filePath: string): number | null {
  const proc = Bun.spawnSync(
    ["ffprobe", "-v", "error", "-select_streams", "v:0", "-skip_frame", "nokey", "-show_entries", "frame=best_effort_timestamp_time", "-of", "csv=p=0", filePath],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0) return null;
  const times = proc.stdout
    .toString()
    .split(/\r?\n/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  if (times.length < 2) return null;
  let maxGap = 0;
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    if (gap > maxGap) maxGap = gap;
  }
  return maxGap;
}

function measureStaticSeconds(filePath: string, duration: number): { staticSec: number; maxStaticRunSec: number; sampledPairs: number } | null {
  if (duration < 1.5) return null;
  const w = 90;
  const h = 160;
  const proc = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-v", "error", "-i", filePath, "-vf", `fps=2,scale=${w}:${h}`, "-f", "rawvideo", "-pix_fmt", "gray", "-"],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0 || proc.stdout.length < w * h * 2) return null;
  const frameSize = w * h;
  const buf = new Uint8Array(proc.stdout);
  const frameCount = Math.floor(buf.length / frameSize);
  // Measure body motion excluding the final 2.0 s end-card hold.
  const endCutoffFrames = Math.max(2, frameCount - 4);
  let staticPairs = 0;
  let currentRun = 0;
  let maxRun = 0;
  const pairs = Math.max(0, endCutoffFrames - 1);
  for (let f = 1; f < endCutoffFrames; f++) {
    const a = f * frameSize;
    const b = (f - 1) * frameSize;
    let diff = 0;
    for (let i = 0; i < frameSize; i++) diff += Math.abs(buf[a + i] - buf[b + i]);
    const mad = diff / frameSize;
    if (mad < 1.2) {
      staticPairs++;
      currentRun++;
      if (currentRun > maxRun) maxRun = currentRun;
    } else {
      currentRun = 0;
    }
  }
  return {
    staticSec: Math.round(staticPairs * 0.5 * 100) / 100,
    maxStaticRunSec: Math.round(maxRun * 0.5 * 100) / 100,
    sampledPairs: pairs,
  };
}

interface ProbeOutput {
  streams?: ProbeStream[];
  format?: { duration?: string };
}

function runProbe(filePath: string): ProbeOutput {
  const proc = Bun.spawnSync(
    ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", filePath],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0) {
    throw new Error(proc.stderr.toString().trim() || "ffprobe failed");
  }
  return JSON.parse(proc.stdout.toString()) as ProbeOutput;
}

function measureFrame1Luma(filePath: string): { mean: number; std: number } {
  const proc = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-v", "error", "-i", filePath, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0 || proc.stdout.length === 0) {
    throw new Error(proc.stderr.toString().trim() || "failed to decode frame 1");
  }
  const pixels = new Uint8Array(proc.stdout);
  let sum = 0;
  for (let i = 0; i < pixels.length; i++) sum += pixels[i];
  const mean = sum / pixels.length;
  let sq = 0;
  for (let i = 0; i < pixels.length; i++) {
    const diff = pixels[i] - mean;
    sq += diff * diff;
  }
  return { mean, std: Math.sqrt(sq / pixels.length) };
}

function measureGameplayDupRatio(filePath: string, vDur: number, fps: number | null): number | null {
  if (!fps || fps <= 0 || !Number.isFinite(vDur) || vDur <= 1.5) return null;
  const gpDur = Math.max(1.0, vDur - 2.5);
  const expectedFrames = Math.round(gpDur * fps);
  if (expectedFrames < 15) return null;
  const proc = Bun.spawnSync(
    [
      "ffmpeg", "-nostdin", "-v", "info", "-t", gpDur.toFixed(3),
      "-i", filePath, "-vf", "scale=360:-2,mpdecimate,showinfo", "-f", "null", "-",
    ],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0) return null;
  const matches = proc.stderr.toString().match(/pts_time:/g);
  const kept = matches ? matches.length : 0;
  if (kept <= 0) return null;
  return Math.round(Math.max(0, Math.min(1, (expectedFrames - kept) / expectedFrames)) * 1000) / 1000;
}

function measureLoudness(filePath: string): number | null {
  const proc = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-i", filePath, "-af", "ebur128=framelog=quiet", "-f", "null", "-"],
    { stdout: "pipe", stderr: "pipe" },
  );
  const stderr = proc.stderr.toString();
  let last: number | null = null;
  for (const match of stderr.matchAll(LUFS_RE)) {
    last = Number(match[1]);
  }
  return last;
}

const FONT_5X7: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "s": ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
};

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + data.length + 4);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePngRgb(bytes: Uint8Array): { width: number; height: number; pixels: Uint8Array; bpp: number } | null {
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 2;
  const idatParts: Uint8Array[] = [];
  while (pos + 8 <= bytes.length) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset + pos, 8);
    const len = dv.getUint32(0);
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    const data = bytes.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      const iv = new DataView(data.buffer, data.byteOffset, data.byteLength);
      width = iv.getUint32(0);
      height = iv.getUint32(4);
      if (data[8] !== 8 || (data[9] !== 2 && data[9] !== 6)) return null;
      colorType = data[9];
    } else if (type === "IDAT") {
      idatParts.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const totalLen = idatParts.reduce((s, p) => s + p.length, 0);
  const joined = new Uint8Array(totalLen);
  let off = 0;
  for (const p of idatParts) {
    joined.set(p, off);
    off += p.length;
  }
  const raw = new Uint8Array(inflateSync(joined));
  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const dstStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[rowStart + x];
      const left = x >= bpp ? pixels[dstStart + x - bpp] : 0;
      const up = y > 0 ? pixels[dstStart - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? pixels[dstStart - stride + x - bpp] : 0;
      let val = v;
      if (filter === 1) val = (v + left) & 0xff;
      else if (filter === 2) val = (v + up) & 0xff;
      else if (filter === 3) val = (v + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) val = (v + paeth(left, up, upLeft)) & 0xff;
      pixels[dstStart + x] = val;
    }
  }
  return { width, height, pixels, bpp };
}

function encodePngRgb(width: number, height: number, pixels: Uint8Array, bpp: number): Uint8Array {
  const stride = width * bpp;
  const raw = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width);
  dv.setUint32(4, height);
  ihdr[8] = 8;
  ihdr[9] = bpp === 4 ? 6 : 2;
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const c1 = pngChunk("IHDR", ihdr);
  const c2 = pngChunk("IDAT", new Uint8Array(deflateSync(raw)));
  const c3 = pngChunk("IEND", new Uint8Array(0));
  const out = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  let p = 0;
  for (const part of [sig, c1, c2, c3]) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

function drawBitmapText(pixels: Uint8Array, imgW: number, imgH: number, bpp: number, text: string, x0: number, y0: number, scale = 2): void {
  let cursor = x0;
  for (const ch of text) {
    const glyph = FONT_5X7[ch];
    if (glyph) {
      for (let gy = 0; gy < 7; gy++) {
        for (let gx = 0; gx < 5; gx++) {
          if (glyph[gy][gx] !== "1") continue;
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              const px = cursor + gx * scale + sx;
              const py = y0 + gy * scale + sy;
              if (px < 0 || py < 0 || px >= imgW || py >= imgH) continue;
              const idx = (py * imgW + px) * bpp;
              pixels[idx] = 235;
              pixels[idx + 1] = 240;
              pixels[idx + 2] = 248;
              if (bpp === 4) pixels[idx + 3] = 255;
            }
          }
        }
      }
    }
    cursor += 6 * scale;
  }
}

function sampleTimestamps(duration: number, everySec: number | null): number[] {
  const raw: number[] = [];
  if (everySec !== null && everySec > 0) {
    for (let t = 0; t < duration - 0.1; t += everySec) raw.push(t);
    raw.push(Math.max(0, duration - 0.5));
  } else {
    raw.push(0.0, 1.5, 3.0, duration * 0.5, duration * 0.75, Math.max(0.0, duration - 0.5));
  }
  const stamps: number[] = [];
  for (const ts of raw) {
    const clamped = Math.round(Math.max(0.0, Math.min(ts, Math.max(0.0, duration - 0.05))) * 100) / 100;
    if (stamps.length === 0 || stamps.every((prev) => Math.abs(clamped - prev) >= 0.25)) {
      stamps.push(clamped);
    }
  }
  return stamps.slice(0, 12).sort((a, b) => a - b);
}

function buildContactSheet(videoPath: string, duration: number, outPath: string, everySec: number | null): void {
  const tileW = 270;
  const tileH = 480;
  const pad = 12;
  const barH = 24;
  const stamps = sampleTimestamps(duration, everySec);
  const topH = Math.round(tileH * SAFE_TOP);
  const botY = Math.round(tileH * (1 - SAFE_BOTTOM));
  const botH = tileH - botY;
  const sideW = Math.round(tileW * SAFE_SIDE);
  const safeW = tileW - 2 * sideW;
  const safeH = botY - topH;

  const tmp = mkdtempSync(path.join(os.tmpdir(), "reels-sheet-"));
  try {
    const tilePaths: string[] = [];
    for (let i = 0; i < stamps.length; i++) {
      const tilePath = path.join(tmp, `tile_${i}.png`);
      const tikTokRightX = Math.round(tileW * (1 - 140 / 1080));
      const vf = [
        `scale=${tileW}:${tileH}:force_original_aspect_ratio=increase`,
        `crop=${tileW}:${tileH}`,
        `drawbox=x=0:y=0:w=${tileW}:h=${topH}:color=red@0.35:t=fill`,
        `drawbox=x=0:y=${botY}:w=${tileW}:h=${botH}:color=red@0.35:t=fill`,
        `drawbox=x=0:y=${topH}:w=${sideW}:h=${safeH}:color=red@0.35:t=fill`,
        `drawbox=x=${tileW - sideW}:y=${topH}:w=${sideW}:h=${safeH}:color=red@0.35:t=fill`,
        `drawbox=x=${tikTokRightX}:y=${topH}:w=4:h=${safeH}:color=cyan@1.0:t=fill`,
        `drawbox=x=${sideW}:y=${topH}:w=${tikTokRightX - sideW}:h=${safeH}:color=lime@0.85:t=2`,
        `pad=${tileW + pad}:${tileH + barH + 2 * pad}:${Math.floor(pad / 2)}:${pad}:color=#14161a`,
      ].join(",");
      const proc = Bun.spawnSync(
        ["ffmpeg", "-nostdin", "-y", "-v", "error", "-ss", stamps[i].toFixed(3), "-i", videoPath, "-frames:v", "1", "-vf", vf, tilePath],
        { stdout: "pipe", stderr: "pipe" },
      );
      if (proc.exitCode !== 0 || !existsSync(tilePath)) {
        throw new Error(proc.stderr.toString().trim() || `failed to extract frame at ${stamps[i].toFixed(2)}s`);
      }
      tilePaths.push(tilePath);
    }

    mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    const inputs: string[] = [];
    for (const tp of tilePaths) inputs.push("-i", tp);
    const joinFilter =
      tilePaths.length > 1
        ? `hstack=inputs=${tilePaths.length},pad=iw+${pad}:ih:${Math.floor(pad / 2)}:0:color=#14161a`
        : `pad=iw+${pad}:ih:${Math.floor(pad / 2)}:0:color=#14161a`;
    const sheetProc = Bun.spawnSync(
      ["ffmpeg", "-nostdin", "-y", "-v", "error", ...inputs, "-filter_complex", joinFilter, "-frames:v", "1", outPath],
      { stdout: "pipe", stderr: "pipe" },
    );
    if (sheetProc.exitCode !== 0) {
      throw new Error(sheetProc.stderr.toString().trim() || "failed to compose contact sheet");
    }

    // Stamp timestamp labels in pure TS (no libfreetype/drawtext dependency).
    const decoded = decodePngRgb(new Uint8Array(readFileSync(outPath)));
    if (decoded) {
      const slotW = tileW + pad;
      const labelY = pad + tileH + 7;
      for (let i = 0; i < stamps.length; i++) {
        const label = `${stamps[i].toFixed(1)}s`;
        const textW = label.length * 12;
        const labelX = Math.floor(pad / 2) + i * slotW + Math.floor((slotW - textW) / 2);
        drawBitmapText(decoded.pixels, decoded.width, decoded.height, decoded.bpp, label, labelX, labelY, 2);
      }
      writeFileSync(outPath, encodePngRgb(decoded.width, decoded.height, decoded.pixels, decoded.bpp));
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

interface Args {
  video: string;
  sheet: string | null;
  everySec: number | null;
  json: boolean;
  minSec: number;
  maxSec: number;
  noLoudness: boolean;
}

function parseArgs(argv: string[]): Args {
  let video: string | null = null;
  let sheet: string | null = null;
  let everySec: number | null = null;
  let json = false;
  let minSec = 6.0;
  let maxSec = 30.0;
  let noLoudness = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: bun run reels_check.ts VIDEO.mp4 [--sheet OUT.png] [--every SEC] [--json] [--min-sec 6] [--max-sec 30] [--no-loudness]",
      );
      process.exit(0);
    } else if (arg === "--sheet") {
      sheet = argv[++i] ?? null;
      if (!sheet) throw new Error("--sheet requires an output path");
    } else if (arg === "--every") {
      everySec = Number(argv[++i]);
      if (!Number.isFinite(everySec) || everySec <= 0) throw new Error("--every must be a positive number");
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--min-sec") {
      minSec = Number(argv[++i]);
      if (!Number.isFinite(minSec)) throw new Error("--min-sec must be a number");
    } else if (arg === "--max-sec") {
      maxSec = Number(argv[++i]);
      if (!Number.isFinite(maxSec)) throw new Error("--max-sec must be a number");
    } else if (arg === "--no-loudness") {
      noLoudness = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option ${arg}`);
    } else if (!video) {
      video = arg;
    } else {
      throw new Error(`unexpected argument ${arg}`);
    }
  }
  if (!video) throw new Error("expected a video path");
  return { video, sheet, everySec, json, minSec, maxSec, noLoudness };
}

function main(): number {
  let args: Args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }

  if (!existsSync(args.video) || !statSync(args.video).isFile()) {
    console.error(`File not found: ${args.video}`);
    return 2;
  }
  if (!Bun.which("ffprobe") || !Bun.which("ffmpeg")) {
    console.error("ffmpeg and ffprobe are required on PATH");
    return 2;
  }

  try {
    const errors: string[] = [];
    const warnings: string[] = [];
    const probe = runProbe(args.video);
    const streams = probe.streams ?? [];
    const fmt = probe.format ?? {};
    const vstream = streams.find((s) => s.codec_type === "video");
    const astream = streams.find((s) => s.codec_type === "audio");

    if (!vstream) {
      const report = { path: args.video, pass: false, errors: ["missing video stream"], warnings };
      console.log(args.json ? JSON.stringify(report, null, 2) : `FAIL: ${args.video}\n  ERROR: missing video stream`);
      return 1;
    }

    const width = Number(vstream.width ?? 0);
    const height = Number(vstream.height ?? 0);
    const codec = vstream.codec_name ?? null;
    const pixFmt = vstream.pix_fmt ?? null;
    const fps = parseFps(vstream.avg_frame_rate ?? vstream.r_frame_rate);
    const vDur = Number(vstream.duration ?? fmt.duration ?? 0);
    const aDur = astream ? Number(astream.duration ?? vDur) : null;

    if (width <= 0 || height <= 0 || width >= height) {
      errors.push(`expected 9:16 portrait video, got ${width}x${height}`);
    } else {
      const aspect = width / height;
      if (Math.abs(aspect - TARGET_ASPECT) / TARGET_ASPECT > 0.01) {
        errors.push(`aspect ratio ${aspect.toFixed(4)} is not 9:16 (${TARGET_ASPECT.toFixed(4)}); got ${width}x${height}`);
      }
      if (width < 720 || height < 1280) {
        errors.push(`resolution ${width}x${height} below minimum 720x1280 (target 1080x1920)`);
      } else if (width < 1080 || height < 1920) {
        warnings.push(`resolution ${width}x${height} below recommended 1080x1920`);
      }
    }

    if (codec !== "h264") errors.push(`video codec ${JSON.stringify(codec)} must be 'h264'`);
    if (pixFmt !== "yuv420p") {
      errors.push(
        `pixel format ${JSON.stringify(pixFmt)} must be 'yuv420p'` +
        (pixFmt === "yuvj420p" ? " (JPEG inputs force full-range yuvj420p; add scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -color_range tv)" : ""),
      );
    }

    const colorTags = {
      primaries: vstream.color_primaries ?? null,
      transfer: vstream.color_transfer ?? null,
      space: vstream.color_space ?? null,
      range: vstream.color_range ?? null,
    };
    if (colorTags.primaries !== "bt709" || colorTags.transfer !== "bt709" || colorTags.space !== "bt709") {
      warnings.push(
        `color tags not all bt709 (primaries=${colorTags.primaries ?? "unset"}, transfer=${colorTags.transfer ?? "unset"}, space=${colorTags.space ?? "unset"}); encode with -x264-params "colorprim=bt709:transfer=bt709:colormatrix=bt709:range=tv"`,
      );
    }

    if (fps === null) warnings.push("could not determine frame rate");
    else if (fps < 24 || fps > 60) errors.push(`frame rate ${fps.toFixed(2)} fps outside supported 24-60 fps range`);
    else if (Math.abs(fps - 30) > 0.05) warnings.push(`frame rate is ${fps.toFixed(3)} fps (target exact 30 fps; use -video_track_timescale 15360 when concatenating)`);

    const maxKeyframeGapSec = measureMaxKeyframeGapSec(args.video);
    if (maxKeyframeGapSec !== null && maxKeyframeGapSec > 1.5) {
      warnings.push(`max keyframe interval ${maxKeyframeGapSec.toFixed(2)}s exceeds ~1s (-g 30)`);
    }

    const videoBitRate = Number(vstream.bit_rate ?? 0);
    if (videoBitRate > 0 && videoBitRate < 1_500_000) {
      warnings.push(`video bitrate ${(videoBitRate / 1e6).toFixed(2)} Mbps is low for 1080x1920 gameplay (target >= 4-8 Mbps to avoid blur)`);
    }

    const motion = measureStaticSeconds(args.video, vDur);
    if (motion && motion.maxStaticRunSec >= 2.0) {
      errors.push(`body has a ${motion.maxStaticRunSec.toFixed(1)}s contiguous static/frozen span (still images and frozen modals are banned in Reels ads)`);
    } else if (motion && motion.staticSec > 3.0) {
      warnings.push(`video body has ${motion.staticSec.toFixed(1)}s of near-static frames (avoid slow slideshows or static images)`);
    }

    const gameplayDupRatio = measureGameplayDupRatio(args.video, vDur, fps);
    if (gameplayDupRatio !== null) {
      if (gameplayDupRatio > 0.25) {
        errors.push(`gameplay has ${(gameplayDupRatio * 100).toFixed(1)}% duplicate frames (choppy capture; use deterministic CFR stepping instead of CDP screencast or wall-clock screenshot loops)`);
      } else if (gameplayDupRatio > 0.12) {
        warnings.push(`gameplay has ${(gameplayDupRatio * 100).toFixed(1)}% duplicate frames (check for capture stutter; target <= 5% on active gameplay)`);
      }
    }

    if (vDur < args.minSec || vDur > args.maxSec) {
      errors.push(`duration ${vDur.toFixed(2)}s outside allowed range [${args.minSec}s, ${args.maxSec}s]`);
    } else if (vDur < 8.0 || vDur > 15.0) {
      warnings.push(`duration ${vDur.toFixed(2)}s outside 8-15s Reels target (15s max)`);
    }

    let avDelta: number | null = null;
    if (!astream) {
      errors.push("missing audio stream");
    } else if (aDur !== null) {
      avDelta = Math.abs(vDur - aDur);
      if (avDelta > 0.05) errors.push(`audio/video duration mismatch ${avDelta.toFixed(3)}s (max 0.050s)`);
    }

    const faststart = checkFaststart(args.video);
    if (faststart === false) {
      errors.push("missing +faststart (moov atom follows mdat; re-encode with -movflags +faststart)");
    }

    const luma = measureFrame1Luma(args.video);
    if (luma.mean < 8.0 && luma.std < 5.0) {
      errors.push(
        `frame 1 is black (mean luma ${luma.mean.toFixed(1)}, std ${luma.std.toFixed(1)}); open on lit motion instead of a fade from black`,
      );
    } else if (luma.std < 3.0) {
      errors.push(
        `frame 1 is flat/solid (mean luma ${luma.mean.toFixed(1)}, std ${luma.std.toFixed(1)}); avoid solid title cards as the feed thumbnail`,
      );
    }

    if (args.sheet) {
      buildContactSheet(args.video, vDur, args.sheet, args.everySec);
    }

    let loudness: number | null = null;
    if (!args.noLoudness && astream) {
      loudness = measureLoudness(args.video);
      if (loudness === null) warnings.push("could not measure integrated loudness (LUFS)");
      else if (loudness < -16.0 || loudness > -12.0) {
        errors.push(`integrated loudness ${loudness.toFixed(1)} LUFS outside [-16, -12] (target -14 LUFS)`);
      }
    }

    const report = {
      path: args.video,
      pass: errors.length === 0,
      width,
      height,
      codec,
      pixFmt,
      fps: fps !== null ? Math.round(fps * 1000) / 1000 : null,
      colorTags,
      videoBitRate: videoBitRate > 0 ? videoBitRate : null,
      maxKeyframeGapSec: maxKeyframeGapSec !== null ? Math.round(maxKeyframeGapSec * 1000) / 1000 : null,
      staticSec: motion?.staticSec ?? null,
      maxStaticRunSec: motion?.maxStaticRunSec ?? null,
      gameplayDupRatio,
      durationSec: Math.round(vDur * 1000) / 1000,
      audioDurationSec: aDur !== null ? Math.round(aDur * 1000) / 1000 : null,
      avDeltaSec: avDelta !== null ? Math.round(avDelta * 10000) / 10000 : null,
      faststart,
      frame1LumaMean: Math.round(luma.mean * 100) / 100,
      frame1LumaStd: Math.round(luma.std * 100) / 100,
      loudnessLufs: loudness !== null ? Math.round(loudness * 100) / 100 : null,
      sheet: args.sheet,
      errors,
      warnings,
    };

    if (args.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(
        `${report.pass ? "PASS" : "FAIL"}: ${report.path} (${width}x${height}, ${codec}/${pixFmt}, ${report.fps} fps, ${report.durationSec}s)`,
      );
      for (const err of errors) console.log(`  ERROR: ${err}`);
      for (const warn of warnings) console.log(`  WARN:  ${warn}`);
      if (report.sheet) console.log(`  SHEET: ${report.sheet}`);
    }
    return report.pass ? 0 : 1;
  } catch (err) {
    console.error(`Error inspecting ${args.video}: ${err instanceof Error ? err.message : String(err)}`);
    return 2;
  }
}

process.exit(main());
