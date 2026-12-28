#!/usr/bin/env bun
/**
 * Audit game audio files for sample rate, loudness, true peak, leading silence,
 * loop-seam clicks, and oversized uncompressed WAV music files.
 *
 * Usage:
 *   bun run audio_lint.ts FILE_OR_DIR... [--type music|sfx|vo] [--loop] [--json]
 *
 * Exit: 0 pass, 1 lint error(s), 2 bad input or missing ffmpeg/ffprobe.
 */

import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const AUDIO_EXTS = new Set([".wav", ".mp3", ".ogg", ".m4a", ".opus", ".flac"]);
const LUFS_RE = /^\s*I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/gm;
const PEAK_RE = /^\s*Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/gm;

type AudioType = "music" | "sfx" | "vo";

function collectFiles(inputs: string[]): string[] {
  const out: string[] = [];
  for (const p of inputs) {
    if (!existsSync(p)) throw new Error(`Path not found: ${p}`);
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const entry of readdirSync(p, { withFileTypes: true })) {
        const full = path.join(p, entry.name);
        if (entry.isDirectory()) out.push(...collectFiles([full]));
        else if (AUDIO_EXTS.has(path.extname(entry.name).toLowerCase())) out.push(full);
      }
    } else if (AUDIO_EXTS.has(path.extname(p).toLowerCase())) {
      out.push(p);
    }
  }
  return out.sort();
}

function probeAudio(file: string): { sampleRate: number; channels: number; codec: string; duration: number } {
  const proc = Bun.spawnSync(
    ["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,channels,codec_name:format=duration", "-of", "json", file],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0) throw new Error(proc.stderr.toString().trim() || "ffprobe failed");
  const parsed = JSON.parse(proc.stdout.toString()) as {
    streams?: Array<{ sample_rate?: string; channels?: number; codec_name?: string }>;
    format?: { duration?: string };
  };
  const s = parsed.streams?.[0];
  if (!s) throw new Error("no audio stream found");
  return {
    sampleRate: Number(s.sample_rate ?? 0),
    channels: Number(s.channels ?? 0),
    codec: s.codec_name ?? "unknown",
    duration: Number(parsed.format?.duration ?? 0),
  };
}

function scanLoudnessAndPeak(file: string): { lufs: number | null; peakDb: number | null } {
  const proc = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-i", file, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"],
    { stdout: "pipe", stderr: "pipe" },
  );
  const stderr = proc.stderr.toString();
  let lufs: number | null = null;
  for (const m of stderr.matchAll(LUFS_RE)) lufs = Number(m[1]);
  let peakDb: number | null = null;
  for (const m of stderr.matchAll(PEAK_RE)) peakDb = Number(m[1]);
  return { lufs, peakDb };
}

function analyzePcm(file: string, sampleRate: number): { leadingSilenceMs: number; seamJump: number; maxAbs: number } | null {
  const proc = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-v", "error", "-i", file, "-ac", "1", "-f", "f32le", "-"],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0 || proc.stdout.length < 8) return null;
  const buf = proc.stdout;
  const samples = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
  let firstLoud = samples.length;
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > maxAbs) maxAbs = a;
    if (firstLoud === samples.length && a > 0.01) firstLoud = i;
  }
  const leadingSilenceMs = sampleRate > 0 ? (firstLoud / sampleRate) * 1000 : 0;
  const seamJump = samples.length > 1 ? Math.abs(samples[samples.length - 1] - samples[0]) : 0;
  return { leadingSilenceMs, seamJump, maxAbs };
}

function parseArgs(argv: string[]): { paths: string[]; type: AudioType; loop: boolean; json: boolean } {
  const paths: string[] = [];
  let type: AudioType = "sfx";
  let loop = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log("Usage: bun run audio_lint.ts FILE_OR_DIR... [--type music|sfx|vo] [--loop] [--json]");
      process.exit(0);
    } else if (arg === "--type") {
      const val = argv[++i];
      if (val !== "music" && val !== "sfx" && val !== "vo") throw new Error("--type must be music, sfx, or vo");
      type = val;
    } else if (arg === "--loop") {
      loop = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      paths.push(arg);
    }
  }
  if (paths.length === 0) throw new Error("Expected at least one audio file or directory");
  return { paths, type, loop, json };
}

function main(): void {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }
  if (!Bun.which("ffprobe") || !Bun.which("ffmpeg")) {
    console.error("ffmpeg and ffprobe are required on PATH");
    process.exit(2);
  }

  let files: string[];
  try {
    files = collectFiles(args.paths);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }
  if (files.length === 0) {
    console.error("No supported audio files found");
    process.exit(2);
  }

  const results = files.map((file) => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const info = probeAudio(file);
    const sizeBytes = statSync(file).size;
    const ext = path.extname(file).toLowerCase();

    if (info.sampleRate < 32000) errors.push(`sample rate ${info.sampleRate} Hz below minimum 32000 Hz`);
    else if (info.sampleRate !== 48000) warnings.push(`sample rate ${info.sampleRate} Hz (recommended 48000 Hz)`);

    if (args.type === "music" && ext === ".wav" && sizeBytes > 2 * 1024 * 1024) {
      errors.push(`uncompressed WAV music file is ${(sizeBytes / (1024 * 1024)).toFixed(1)} MB; compress to OGG/Opus/AAC`);
    }

    const { lufs, peakDb } = scanLoudnessAndPeak(file);
    if (peakDb !== null && peakDb > -0.3) {
      errors.push(`true peak ${peakDb.toFixed(2)} dBFS exceeds -0.3 dBTP ceiling (risk of clipping)`);
    }
    if ((args.type === "music" || args.type === "vo") && lufs !== null && (lufs < -18.5 || lufs > -13.5)) {
      warnings.push(`loudness ${lufs.toFixed(1)} LUFS outside -16 LUFS ±2.5 LU mobile/web target`);
    }

    const pcm = analyzePcm(file, info.sampleRate);
    if (pcm) {
      if (args.type === "sfx" && pcm.leadingSilenceMs > 15) {
        errors.push(`leading silence ${pcm.leadingSilenceMs.toFixed(1)} ms exceeds 15 ms impact budget`);
      }
      if (args.loop && pcm.seamJump > 0.08) {
        errors.push(`loop seam jump ${pcm.seamJump.toFixed(3)} risks audible click (render 3 cycles and slice middle)`);
      }
      if (pcm.maxAbs >= 0.999) {
        warnings.push(`peak amplitude ${pcm.maxAbs.toFixed(3)} near full scale; verify no baked-in clipping`);
      }
    }

    return {
      file,
      type: args.type,
      pass: errors.length === 0,
      sampleRate: info.sampleRate,
      durationSec: Number(info.duration.toFixed(3)),
      lufs,
      peakDb,
      leadingSilenceMs: pcm ? Number(pcm.leadingSilenceMs.toFixed(1)) : null,
      seamJump: pcm ? Number(pcm.seamJump.toFixed(4)) : null,
      errors,
      warnings,
    };
  });

  const pass = results.every((r) => r.pass);
  const report = { pass, count: results.length, files: results };
  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`${pass ? "PASS" : "FAIL"}: ${results.length} audio file(s)`);
    for (const r of results) {
      for (const e of r.errors) console.log(`  ERROR ${r.file}: ${e}`);
      for (const w of r.warnings) console.log(`  WARN  ${r.file}: ${w}`);
    }
  }
  process.exit(pass ? 0 : 1);
}

main();
