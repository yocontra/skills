#!/usr/bin/env bun
/**
 * Find flicker and pops in consecutive rendered frames.
 *
 * A pixel flickers when it jumps one way and straight back, more than once. A pop is a
 * region whose change from one frame to the next is far above its own normal
 * change, such as an LOD swap. The result says where to look; a strobe, a spark, or
 * a muzzle flash is a correct hit that you can ignore. Use steady time steps and at
 * least ten frames, and compare a fix with the take before it.
 *
 * Usage: bun run flicker.ts FRAME_DIR_OR_FILES... [--out DIR] [--threshold 12]
 * Exit: 0 nothing found, 1 something to look at, 2 bad input.
 */

import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { deflateSync, inflateSync } from "node:zlib";

const TILE = 64;
const SUFFIXES = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const PNG_SIG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

// CRC-32 table for PNG chunk encoding.
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[i] = c >>> 0;
}

function crc32(typeBytes: Uint8Array, data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < typeBytes.length; i++) c = CRC_TABLE[(c ^ typeBytes[i]) & 0xff] ^ (c >>> 8);
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = Buffer.from(type, "ascii");
  const out = new Uint8Array(8 + data.length + 4);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  out.set(typeBytes, 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(typeBytes, data), false);
  return out;
}

/** Encode an 8-bit grayscale (colorType=0) or RGB (colorType=2) image to PNG. */
function encodePng(width: number, height: number, pixels: Uint8Array, colorType: 0 | 2): Uint8Array {
  const channels = colorType === 0 ? 1 : 3;
  const stride = width * channels;
  const raw = new Uint8Array(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + stride)] = 0; // filter byte: None
    raw.set(pixels.subarray(y * stride, (y + 1) * stride), y * (1 + stride) + 1);
  }
  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, width, false);
  iv.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = colorType;
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const idat = new Uint8Array(deflateSync(raw));
  const chunks = [PNG_SIG, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", new Uint8Array(0))];
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

interface RgbImage {
  width: number;
  height: number;
  rgb: Uint8Array;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/** Decode standard 8-bit non-interlaced PNGs (gray, RGB, gray+alpha, RGBA). Returns null if unsupported. */
function decodePng(bytes: Uint8Array): RgbImage | null {
  if (bytes.length < 24) return null;
  for (let i = 0; i < PNG_SIG.length; i++) {
    if (bytes[i] !== PNG_SIG[i]) return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatParts: Uint8Array[] = [];

  while (pos + 8 <= bytes.length) {
    const len = view.getUint32(pos, false);
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    const start = pos + 8;
    const end = start + len;
    if (end + 4 > bytes.length) return null;
    if (type === "IHDR") {
      if (len < 13) return null;
      width = view.getUint32(start, false);
      height = view.getUint32(start + 4, false);
      bitDepth = bytes[start + 8];
      colorType = bytes[start + 9];
      interlace = bytes[start + 12];
      if (bitDepth !== 8 || interlace !== 0) return null;
      if (colorType !== 0 && colorType !== 2 && colorType !== 4 && colorType !== 6) return null;
    } else if (type === "IDAT") {
      idatParts.push(bytes.subarray(start, end));
    } else if (type === "IEND") {
      break;
    }
    pos = end + 4;
  }

  if (width <= 0 || height <= 0 || idatParts.length === 0) return null;
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 4 ? 2 : 4;
  const stride = width * channels;
  const joined = Buffer.concat(idatParts);
  const inflated = new Uint8Array(inflateSync(joined));
  if (inflated.length < height * (1 + stride)) return null;

  const data = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (1 + stride)];
    const srcOff = y * (1 + stride) + 1;
    const dstOff = y * stride;
    const prevOff = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const raw = inflated[srcOff + x];
      const left = x >= channels ? data[dstOff + x - channels] : 0;
      const up = y > 0 ? data[prevOff + x] : 0;
      const upLeft = y > 0 && x >= channels ? data[prevOff + x - channels] : 0;
      let val = raw;
      if (filter === 1) val = raw + left;
      else if (filter === 2) val = raw + up;
      else if (filter === 3) val = raw + ((left + up) >> 1);
      else if (filter === 4) val = raw + paeth(left, up, upLeft);
      else if (filter !== 0) return null;
      data[dstOff + x] = val & 0xff;
    }
  }

  const rgb = new Uint8Array(width * height * 3);
  if (colorType === 2) {
    rgb.set(data);
  } else if (colorType === 6) {
    for (let i = 0, j = 0; i < width * height; i++, j += 4) {
      rgb[i * 3] = data[j];
      rgb[i * 3 + 1] = data[j + 1];
      rgb[i * 3 + 2] = data[j + 2];
    }
  } else if (colorType === 0) {
    for (let i = 0; i < width * height; i++) {
      const g = data[i];
      rgb[i * 3] = g;
      rgb[i * 3 + 1] = g;
      rgb[i * 3 + 2] = g;
    }
  } else {
    for (let i = 0, j = 0; i < width * height; i++, j += 2) {
      const g = data[j];
      rgb[i * 3] = g;
      rgb[i * 3 + 1] = g;
      rgb[i * 3 + 2] = g;
    }
  }
  return { width, height, rgb };
}

function decodeViaFfmpeg(filePath: string): RgbImage {
  const probe = Bun.spawnSync(
    ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", filePath],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (probe.exitCode !== 0) {
    throw new Error(`cannot read image ${filePath}: ${probe.stderr.toString().trim() || "ffprobe failed"}`);
  }
  const parsed = JSON.parse(probe.stdout.toString()) as { streams?: Array<{ width?: number; height?: number }> };
  const stream = parsed.streams?.[0];
  if (!stream?.width || !stream?.height) throw new Error(`cannot determine dimensions of ${filePath}`);
  const dec = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-v", "error", "-i", filePath, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (dec.exitCode !== 0) {
    throw new Error(`ffmpeg failed decoding ${filePath}: ${dec.stderr.toString().trim()}`);
  }
  return { width: stream.width, height: stream.height, rgb: new Uint8Array(dec.stdout) };
}

function loadRgb(filePath: string): RgbImage {
  if (path.extname(filePath).toLowerCase() === ".png") {
    const bytes = readFileSync(filePath);
    const decoded = decodePng(bytes);
    if (decoded) return decoded;
  }
  return decodeViaFfmpeg(filePath);
}

function rgbToLuma(img: RgbImage): Float32Array {
  const n = img.width * img.height;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = 0.299 * img.rgb[i * 3] + 0.587 * img.rgb[i * 3 + 1] + 0.114 * img.rgb[i * 3 + 2];
  }
  return out;
}

/** Sort 2.png before 10.png. */
function naturalKey(name: string): Array<number | string> {
  return name.split(/(\d+)/).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
}

function compareNatural(a: string, b: string): number {
  const ka = naturalKey(path.basename(a));
  const kb = naturalKey(path.basename(b));
  const len = Math.min(ka.length, kb.length);
  for (let i = 0; i < len; i++) {
    if (ka[i] === kb[i]) continue;
    if (typeof ka[i] === "number" && typeof kb[i] === "number") return (ka[i] as number) - (kb[i] as number);
    return String(ka[i]) < String(kb[i]) ? -1 : 1;
  }
  return ka.length - kb.length;
}

function findFrames(paths: string[]): string[] {
  const files: string[] = [];
  const loose: string[] = [];
  for (const p of paths) {
    let st;
    try {
      st = statSync(p);
    } catch {
      loose.push(p);
      continue;
    }
    if (st.isDirectory()) {
      const found = readdirSync(p)
        .filter((name) => SUFFIXES.has(path.extname(name).toLowerCase()))
        .map((name) => path.join(p, name))
        .sort(compareNatural);
      files.push(...found);
    } else {
      loose.push(p);
    }
  }
  // The shell passes 12.png before 2.png.
  loose.sort(compareNatural);
  return files.concat(loose);
}

interface TileGrid {
  rows: number;
  cols: number;
  values: Float32Array;
}

function tileMeans(values: Float32Array, width: number, height: number): TileGrid {
  const rows = Math.ceil(height / TILE);
  const cols = Math.ceil(width / TILE);
  const out = new Float32Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    const y0 = r * TILE;
    const y1 = Math.min(height, y0 + TILE);
    for (let c = 0; c < cols; c++) {
      const x0 = c * TILE;
      const x1 = Math.min(width, x0 + TILE);
      let sum = 0;
      let count = 0;
      for (let y = y0; y < y1; y++) {
        const base = y * width;
        for (let x = x0; x < x1; x++) {
          sum += values[base + x];
          count++;
        }
      }
      out[r * cols + c] = count > 0 ? sum / count : 0;
    }
  }
  return { rows, cols, values: out };
}

interface Pop {
  size: number;
  step: number;
  row: number;
  col: number;
}

function medianOf(nums: Float32Array): number {
  const copy = Array.from(nums).sort((a, b) => a - b);
  const mid = copy.length >> 1;
  return copy.length % 2 === 1 ? copy[mid] : (copy[mid - 1] + copy[mid]) / 2;
}

function analyse(files: string[], threshold: number): { width: number; height: number; rate: Float32Array; pops: Pop[] } {
  const firstImg = loadRgb(files[0]);
  const secondImg = loadRgb(files[1]);
  const { width, height } = firstImg;
  if (secondImg.width !== width || secondImg.height !== height) {
    throw new Error(`${path.basename(files[1])} has a different size`);
  }
  const nPixels = width * height;
  const previous = rgbToLuma(firstImg);
  let current = rgbToLuma(secondImg);

  const reversals = new Float32Array(nPixels);
  const last = new Float32Array(nPixels);
  const age = new Int32Array(nPixels);
  const absDiff = new Float32Array(nPixels);

  for (let i = 0; i < nPixels; i++) {
    const d = current[i] - previous[i];
    absDiff[i] = Math.abs(d);
    if (Math.abs(d) > threshold) last[i] = d;
  }

  const changes: TileGrid[] = [tileMeans(absDiff, width, height)];

  for (let fi = 2; fi < files.length; fi++) {
    const img = loadRgb(files[fi]);
    if (img.width !== width || img.height !== height) {
      throw new Error(`${path.basename(files[fi])} has a different size`);
    }
    const following = rgbToLuma(img);
    for (let i = 0; i < nPixels; i++) {
      const d = following[i] - current[i];
      absDiff[i] = Math.abs(d);
      age[i] += 1;
      if (absDiff[i] > threshold) {
        // After a longer gap it is more likely a texture that moves past.
        if (last[i] * d < 0 && age[i] <= 2) reversals[i] += 1;
        last[i] = d;
        age[i] = 0;
      }
    }
    changes.push(tileMeans(absDiff, width, height));
    current = following;
  }

  // A thin object that passes by reverses a pixel once. Flicker keeps going.
  const denom = files.length - 2;
  const rate = new Float32Array(nPixels);
  for (let i = 0; i < nPixels; i++) {
    rate[i] = reversals[i] < 2 ? 0 : reversals[i] / denom;
  }

  const { rows, cols } = changes[0];
  const nSteps = changes.length;
  const pops: Pop[] = [];
  const colSeries = new Float32Array(nSteps);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      for (let s = 0; s < nSteps; s++) colSeries[s] = changes[s].values[idx];
      const normal = medianOf(colSeries);
      for (let s = 0; s < nSteps; s++) {
        const val = changes[s].values[idx];
        if (val > 4 * normal + 3) {
          pops.push({ size: val - normal, step: s, row: r, col: c });
        }
      }
    }
  }
  pops.sort((a, b) => b.size - a.size);
  return { width, height, rate, pops };
}

/** Three consecutive crops of one tile, enlarged 4x without smoothing. */
function saveStrip(files: string[], middle: number, row: number, col: number, outPath: string): void {
  const start = Math.min(Math.max(middle - 1, 0), files.length - 3);
  const scale = 4;
  const cropW = TILE * scale;
  const stripW = 3 * cropW + 16;
  const stripH = cropW;
  const strip = new Uint8Array(stripW * stripH * 3);

  for (let i = 0; i < 3; i++) {
    const img = loadRgb(files[start + i]);
    const destX0 = i * (cropW + 8);
    for (let sy = 0; sy < TILE; sy++) {
      const srcY = row * TILE + sy;
      if (srcY >= img.height) break;
      for (let sx = 0; sx < TILE; sx++) {
        const srcX = col * TILE + sx;
        if (srcX >= img.width) break;
        const srcIdx = (srcY * img.width + srcX) * 3;
        const r = img.rgb[srcIdx];
        const g = img.rgb[srcIdx + 1];
        const b = img.rgb[srcIdx + 2];
        for (let dy = 0; dy < scale; dy++) {
          const outRowBase = ((sy * scale + dy) * stripW + destX0 + sx * scale) * 3;
          for (let dx = 0; dx < scale; dx++) {
            const p = outRowBase + dx * 3;
            strip[p] = r;
            strip[p + 1] = g;
            strip[p + 2] = b;
          }
        }
      }
    }
  }
  writeFileSync(outPath, encodePng(stripW, stripH, strip, 2));
}

function parseArgs(argv: string[]): { frames: string[]; out: string | null; threshold: number } {
  const frames: string[] = [];
  let out: string | null = null;
  let threshold = 12;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run flicker.ts FRAME_DIR_OR_FILES... [--out DIR] [--threshold 12]");
      process.exit(0);
    } else if (arg === "--out") {
      out = argv[++i] ?? null;
      if (!out) throw new Error("--out requires a directory");
    } else if (arg.startsWith("--out=")) {
      out = arg.slice(6);
    } else if (arg === "--threshold") {
      threshold = Number(argv[++i]);
      if (!Number.isFinite(threshold)) throw new Error("--threshold must be a number");
    } else if (arg.startsWith("--threshold=")) {
      threshold = Number(arg.slice(12));
      if (!Number.isFinite(threshold)) throw new Error("--threshold must be a number");
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option ${arg}`);
    } else {
      frames.push(arg);
    }
  }
  return { frames, out, threshold };
}

function main(): number {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(`flicker: ${err instanceof Error ? err.message : String(err)}`);
    return 2;
  }

  const files = findFrames(args.frames);
  if (files.length < 4) {
    console.error("flicker: need at least 4 consecutive frames");
    return 2;
  }

  let result;
  try {
    result = analyse(files, args.threshold);
  } catch (err) {
    console.error(`flicker: ${err instanceof Error ? err.message : String(err)}`);
    return 2;
  }

  const { width, height, rate, pops } = result;
  const blocks = tileMeans(rate, width, height);
  const indices = Array.from({ length: blocks.values.length }, (_, i) => i).sort(
    (a, b) => blocks.values[b] - blocks.values[a],
  );
  // One pixel in 200 reversing on every frame is visible as sparkle.
  const worst = indices
    .slice(0, 5)
    .filter((i) => blocks.values[i] > 0.005)
    .map((i) => ({ row: Math.floor(i / blocks.cols), col: i % blocks.cols, val: blocks.values[i] }));

  let flickeringPixels = 0;
  for (let i = 0; i < rate.length; i++) {
    if (rate[i] > 0) flickeringPixels++;
  }

  console.log(`${files.length} frames, ${width}x${height}`);
  console.log(`flicker: ${((100 * flickeringPixels) / rate.length).toFixed(3)}% of pixels reverse repeatedly`);
  for (const { row, col, val } of worst) {
    console.log(`  flicker ${(100 * val).toFixed(1)}% at x=${col * TILE} y=${row * TILE}`);
  }
  for (const pop of pops.slice(0, 5)) {
    const pair = `${path.basename(files[pop.step])} -> ${path.basename(files[pop.step + 1])}`;
    console.log(`  pop ${pop.size.toFixed(0)} levels at x=${pop.col * TILE} y=${pop.row * TILE}, ${pair}`);
  }

  if (args.out) {
    mkdirSync(args.out, { recursive: true });
    const heat = new Uint8Array(rate.length);
    for (let i = 0; i < rate.length; i++) {
      heat[i] = Math.min(255, Math.max(0, Math.round(rate[i] * 4 * 255)));
    }
    writeFileSync(path.join(args.out, "flicker-map.png"), encodePng(width, height, heat, 0));
    worst.forEach(({ row, col }, i) => {
      saveStrip(files, Math.floor(files.length / 2), row, col, path.join(args.out!, `flicker-${i + 1}.png`));
    });
    pops.slice(0, 5).forEach((pop, i) => {
      saveStrip(files, pop.step, pop.row, pop.col, path.join(args.out!, `pop-${i + 1}.png`));
    });
    console.log(`crops in ${args.out}`);
  }

  return worst.length > 0 || pops.length > 0 ? 1 : 0;
}

process.exit(main());
