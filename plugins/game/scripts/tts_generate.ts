#!/usr/bin/env bun
/**
 * Generate studio voiceover MP3 files for mobile game UA video ads.
 * Zero external npm dependencies; runs on Bun with ffmpeg/ffprobe on PATH.
 *
 * Provider auto-detection order (--provider auto):
 *   1. vertex     (GOOGLE_VERTEX_PROJECT + GOOGLE_VERTEX_SA_B64) — default: gemini-3.1-flash-tts-preview
 *   2. gemini     (GEMINI_API_KEY or GOOGLE_API_KEY)            — default: gemini-2.5-flash-preview-tts
 *   3. elevenlabs (ELEVENLABS_API_KEY)                          — default: eleven_multilingual_v2
 *
 * Usage:
 *   bun run tts_generate.ts --out OUT.mp3 --text "..."
 *     [--voice Kore] [--direction "..."] [--model MODEL]
 *     [--provider auto|vertex|gemini|elevenlabs] [--dry-run] [--json]
 *   bun run tts_generate.ts --analyze FILE.mp3 [--json]
 *
 * Credentials are read strictly from environment variables and never printed.
 * Exit: 0 success, 1 API/encoding error, 2 bad args or missing credentials.
 */

import { createSign } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

type Provider = "auto" | "vertex" | "gemini" | "elevenlabs";
type ResolvedProvider = Exclude<Provider, "auto">;

const DEFAULT_DIRECTION =
  "Expressive, lively, conversational delivery with clear pitch movement, natural emphasis, and authentic energy — never monotone, flat, or robotic.";
const BANNED_DIRECTION_RE = /\b(monotone|deadpan|robotic|flat delivery|emotionless)\b/i;

export interface ProsodyReport {
  voicedFrames: number;
  voicedPitchedFrames: number;
  pitchStdSt: number;
  pitchRangeSt: number;
  energyStdDb: number;
  monotoneRisk: boolean;
}

interface Args {
  analyze?: string;
  out: string;
  text: string;
  voice: string;
  direction: string;
  model?: string;
  provider: Provider;
  dryRun: boolean;
  json: boolean;
}

function normalizeDirection(raw?: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_DIRECTION;
  const withoutNegated = trimmed.replace(
    /\b(?:never|not|no|avoid|without|zero)\s+(?:be\s+|sound\s+)?(?:monotone|deadpan|robotic|flat delivery|emotionless)(?:,\s*(?:flat|robotic|deadpan|monotone|emotionless))*(?:,?\s*(?:or|and)\s+(?:flat|robotic|deadpan|monotone|emotionless))?\b/gi,
    "",
  );
  if (BANNED_DIRECTION_RE.test(withoutNegated)) {
    throw new Error(`--direction must not ask for flat delivery (matched: ${withoutNegated.match(BANNED_DIRECTION_RE)?.[0]})`);
  }
  if (/pitch|variation|monotone/i.test(trimmed)) return trimmed;
  return `${trimmed} Use dynamic pitch variation and lively natural phrasing — never monotone.`;
}

function parseArgs(argv: string[]): Args {
  let analyze: string | undefined;
  let out = "";
  let text = "";
  let voice = "Kore";
  let directionRaw: string | undefined;
  let model: string | undefined;
  let provider: Provider = "auto";
  let dryRun = false;
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") {
      console.log(
        'Usage: bun run tts_generate.ts --out OUT.mp3 --text "..." [--voice Kore] [--direction "..."] [--model MODEL] [--provider auto|vertex|gemini|elevenlabs] [--dry-run] [--json]\n       bun run tts_generate.ts --analyze FILE.mp3 [--json]',
      );
      process.exit(0);
    } else if (a === "--analyze") {
      analyze = argv[++i] ?? "";
    } else if (a === "--out") {
      out = argv[++i] ?? "";
    } else if (a === "--text") {
      text = argv[++i] ?? "";
    } else if (a === "--voice") {
      voice = argv[++i] ?? "";
    } else if (a === "--direction") {
      directionRaw = argv[++i] ?? "";
    } else if (a === "--model") {
      model = argv[++i] ?? "";
    } else if (a === "--provider") {
      const p = argv[++i] ?? "";
      if (!["auto", "vertex", "gemini", "elevenlabs"].includes(p)) {
        throw new Error(`--provider must be auto, vertex, gemini, or elevenlabs (got "${p}")`);
      }
      provider = p as Provider;
    } else if (a === "--dry-run") {
      dryRun = true;
    } else if (a === "--json") {
      json = true;
    } else {
      throw new Error(`Unknown flag: ${a}`);
    }
  }

  if (analyze !== undefined) {
    if (!analyze.trim()) throw new Error("--analyze FILE is required");
    return { analyze: analyze.trim(), out: "", text: "", voice: "", direction: DEFAULT_DIRECTION, provider, dryRun, json };
  }

  if (!out.trim()) throw new Error("--out OUT.mp3 is required");
  if (path.extname(out).toLowerCase() !== ".mp3") throw new Error("--out must end with .mp3");
  if (!text.trim()) throw new Error("--text is required and cannot be empty");
  if (!voice.trim()) throw new Error("--voice cannot be empty");

  return {
    out,
    text: text.trim(),
    voice: voice.trim(),
    direction: normalizeDirection(directionRaw),
    model: model?.trim() || undefined,
    provider,
    dryRun,
    json,
  };
}

function hasVertex(): boolean {
  return Boolean(process.env.GOOGLE_VERTEX_PROJECT?.trim() && process.env.GOOGLE_VERTEX_SA_B64?.trim());
}

function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim());
}

function hasElevenLabs(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY?.trim());
}

function resolveProvider(requested: Provider): ResolvedProvider {
  if (requested !== "auto") {
    if (requested === "vertex" && !hasVertex()) throw new Error("GOOGLE_VERTEX_PROJECT and GOOGLE_VERTEX_SA_B64 are required for --provider vertex");
    if (requested === "gemini" && !hasGeminiKey()) throw new Error("GEMINI_API_KEY or GOOGLE_API_KEY is required for --provider gemini");
    if (requested === "elevenlabs" && !hasElevenLabs()) throw new Error("ELEVENLABS_API_KEY is required for --provider elevenlabs");
    return requested;
  }
  if (hasVertex()) return "vertex";
  if (hasGeminiKey()) return "gemini";
  if (hasElevenLabs()) return "elevenlabs";
  throw new Error("No TTS credentials found; set GOOGLE_VERTEX_PROJECT+GOOGLE_VERTEX_SA_B64, GEMINI_API_KEY/GOOGLE_API_KEY, or ELEVENLABS_API_KEY");
}

function defaultModel(provider: ResolvedProvider): string {
  if (provider === "vertex") return "gemini-3.1-flash-tts-preview";
  if (provider === "gemini") return "gemini-2.5-flash-preview-tts";
  return "eleven_multilingual_v2";
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function mintVertexToken(saJson: { client_email: string; private_key: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: saJson.client_email,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signingInput = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = b64url(signer.sign(saJson.private_key));
  const assertion = `${signingInput}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Vertex OAuth token exchange failed (${res.status}): ${errText.slice(0, 400)}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Vertex OAuth response missing access_token");
  return data.access_token;
}

function decodePcmPart(payload: unknown): { pcm: Buffer; sampleRate: number } {
  const root = payload as {
    candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> } }>;
  };
  const parts = root?.candidates?.[0]?.content?.parts ?? [];
  const audioPart = parts.find((p) => p.inlineData?.mimeType?.toLowerCase().startsWith("audio/"));
  const inline = audioPart?.inlineData;
  if (!inline?.mimeType || !inline.data) {
    throw new Error("TTS response did not include an audio inlineData part");
  }
  const mime = inline.mimeType;
  if (!/^audio\/l16\s*(;|$)/i.test(mime)) {
    throw new Error(`Unsupported TTS audio mimeType: ${mime}`);
  }
  const params = new Map<string, string>();
  for (const seg of mime.split(";").slice(1)) {
    const [k, v] = seg.split("=").map((s) => s.trim().toLowerCase());
    if (k && v) params.set(k, v);
  }
  const sampleRate = Number(params.get("rate") ?? "24000");
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 96000) {
    throw new Error(`Invalid PCM sample rate: ${sampleRate}`);
  }
  const channels = Number(params.get("channels") ?? "1");
  if (channels !== 1) throw new Error(`Expected mono PCM audio, got ${channels} channels`);
  const pcm = Buffer.from(inline.data, "base64");
  if (pcm.length === 0 || pcm.length % 2 !== 0) throw new Error("Returned PCM buffer is empty or misaligned");
  return { pcm, sampleRate };
}

function encodePcmToMp3(pcm: Buffer, sampleRate: number, outPath: string): void {
  mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  const proc = Bun.spawnSync(
    [
      "ffmpeg", "-nostdin", "-v", "error", "-y",
      "-f", "s16le", "-ar", String(sampleRate), "-ac", "1", "-i", "pipe:0",
      "-ar", "48000", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k",
      outPath,
    ],
    { stdin: pcm, stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0) {
    throw new Error(`ffmpeg PCM->MP3 encode failed (${proc.exitCode}): ${proc.stderr.toString().slice(0, 600)}`);
  }
}

function resampleToMp3(inputBytes: Uint8Array, outPath: string): void {
  const tmpIn = `${outPath}.raw.mp3`;
  mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  writeFileSync(tmpIn, inputBytes);
  try {
    const proc = Bun.spawnSync(
      ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", tmpIn, "-ar", "48000", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k", outPath],
      { stdout: "pipe", stderr: "pipe" },
    );
    if (proc.exitCode !== 0) {
      throw new Error(`ffmpeg resample failed (${proc.exitCode}): ${proc.stderr.toString().slice(0, 600)}`);
    }
  } finally {
    rmSync(tmpIn, { force: true });
  }
}

function probeDuration(file: string): number {
  const proc = Bun.spawnSync(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return Number(proc.stdout.toString().trim()) || 0;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) * (b - mean), 0) / values.length;
  return Math.sqrt(variance);
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function analyzeProsody(audioPath: string): ProsodyReport {
  const sr = 16000;
  const frameLen = 640; // 40 ms
  const minLag = Math.floor(sr / 420); // ~38
  const maxLag = Math.floor(sr / 75); // ~213

  const proc = Bun.spawnSync(
    ["ffmpeg", "-nostdin", "-v", "error", "-i", audioPath, "-ar", String(sr), "-ac", "1", "-f", "s16le", "pipe:1"],
    { stdout: "pipe", stderr: "pipe" },
  );
  if (proc.exitCode !== 0) {
    throw new Error(`ffmpeg decode failed for prosody analysis (${proc.exitCode}): ${proc.stderr.toString().slice(0, 400)}`);
  }
  const buf = proc.stdout;
  const totalSamples = Math.floor(buf.byteLength / 2);
  const samples = new Float32Array(totalSamples);
  const view = new DataView(buf.buffer, buf.byteOffset, totalSamples * 2);
  for (let i = 0; i < totalSamples; i++) samples[i] = view.getInt16(i * 2, true) / 32768;

  const frames: Array<{ start: number; db: number }> = [];
  let peakDb = -Infinity;
  for (let start = 0; start + frameLen <= totalSamples; start += frameLen) {
    let sumSq = 0;
    for (let i = 0; i < frameLen; i++) {
      const s = samples[start + i];
      sumSq += s * s;
    }
    const db = 20 * Math.log10(Math.sqrt(sumSq / frameLen) + 1e-9);
    if (db > peakDb) peakDb = db;
    frames.push({ start, db });
  }

  const voiced = frames.filter((f) => f.db >= peakDb - 26 && f.db > -42);
  const energyDb = voiced.map((f) => f.db);
  const semitones: number[] = [];

  for (const f of voiced) {
    let mean = 0;
    for (let i = 0; i < frameLen; i++) mean += samples[f.start + i];
    mean /= frameLen;

    let norm0 = 0;
    for (let i = 0; i < frameLen; i++) {
      const d = samples[f.start + i] - mean;
      norm0 += d * d;
    }
    if (norm0 < 1e-6) continue;

    let bestCorr = 0;
    let bestLag = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let num = 0;
      let denA = 0;
      let denB = 0;
      const n = frameLen - lag;
      for (let i = 0; i < n; i++) {
        const a = samples[f.start + i] - mean;
        const b = samples[f.start + i + lag] - mean;
        num += a * b;
        denA += a * a;
        denB += b * b;
      }
      const den = Math.sqrt(denA * denB);
      if (den < 1e-9) continue;
      const corr = num / den;
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }
    if (bestCorr >= 0.55 && bestLag > 0) {
      const f0 = sr / bestLag;
      semitones.push(12 * Math.log2(f0 / 100));
    }
  }

  const sorted = [...semitones].sort((a, b) => a - b);
  const round2 = (v: number) => Math.round(v * 100) / 100;
  const pitchStdSt = round2(stdDev(semitones));
  const pitchRangeSt = round2(sorted.length >= 2 ? percentile(sorted, 0.9) - percentile(sorted, 0.1) : 0);
  const energyStdDb = round2(stdDev(energyDb));
  const monotoneRisk = semitones.length >= 4 && pitchStdSt < 1.2;

  return {
    voicedFrames: voiced.length,
    voicedPitchedFrames: semitones.length,
    pitchStdSt,
    pitchRangeSt,
    energyStdDb,
    monotoneRisk,
  };
}

function buildPromptText(text: string, direction: string): string {
  return `Synthesize speech. Speak only the transcript, verbatim. Do not read the performance notes or headings aloud.\n\nPERFORMANCE NOTES:\n${direction}\n\nTRANSCRIPT:\n${text}`;
}

async function generateVertex(args: Args, model: string): Promise<void> {
  const project = process.env.GOOGLE_VERTEX_PROJECT!.trim();
  const location = process.env.GOOGLE_VERTEX_LOCATION?.trim() || "global";
  const saDecoded = JSON.parse(Buffer.from(process.env.GOOGLE_VERTEX_SA_B64!.trim(), "base64").toString("utf8")) as {
    client_email?: string;
    private_key?: string;
  };
  if (!saDecoded.client_email || !saDecoded.private_key) {
    throw new Error("GOOGLE_VERTEX_SA_B64 is missing client_email or private_key");
  }
  const token = await mintVertexToken({ client_email: saDecoded.client_email, private_key: saDecoded.private_key });
  const host = location === "global" ? "aiplatform.googleapis.com" : `${location}-aiplatform.googleapis.com`;
  const url = `https://${host}/v1/projects/${encodeURIComponent(project)}/locations/${encodeURIComponent(location)}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: buildPromptText(args.text, args.direction) }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: args.voice } } },
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Vertex TTS API error (${res.status}): ${errText.slice(0, 600)}`);
  }
  const { pcm, sampleRate } = decodePcmPart(await res.json());
  encodePcmToMp3(pcm, sampleRate, path.resolve(args.out));
}

async function generateGeminiApi(args: Args, model: string): Promise<void> {
  const key = (process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim())!;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPromptText(args.text, args.direction) }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: args.voice } } },
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini TTS API error (${res.status}): ${errText.slice(0, 600)}`);
  }
  const { pcm, sampleRate } = decodePcmPart(await res.json());
  encodePcmToMp3(pcm, sampleRate, path.resolve(args.out));
}

async function generateElevenLabs(args: Args, model: string): Promise<void> {
  const key = process.env.ELEVENLABS_API_KEY!.trim();
  const voiceId = /^[A-Za-z0-9]{15,30}$/.test(args.voice) ? args.voice : "EXAVITQu4vr4xnSDxMaL";
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: args.text,
      model_id: model,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs TTS API error (${res.status}): ${errText.slice(0, 600)}`);
  }
  resampleToMp3(new Uint8Array(await res.arrayBuffer()), path.resolve(args.out));
}

async function main(): Promise<number> {
  let args: Args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }

  if (args.analyze) {
    if (!Bun.which("ffmpeg")) {
      console.error("ffmpeg is required on PATH");
      return 2;
    }
    try {
      const target = path.resolve(args.analyze);
      const prosody = analyzeProsody(target);
      const report = { pass: true, file: target, prosody };
      if (args.json) console.log(JSON.stringify(report, null, 2));
      else {
        console.log(
          `${target}: pitchStdSt=${prosody.pitchStdSt} pitchRangeSt=${prosody.pitchRangeSt} energyStdDb=${prosody.energyStdDb} voicedPitched=${prosody.voicedPitchedFrames} monotoneRisk=${prosody.monotoneRisk}`,
        );
      }
      if (prosody.monotoneRisk) {
        console.error(`WARN: monotoneRisk=true (pitchStdSt=${prosody.pitchStdSt} < 1.2 semitones) for ${target}`);
      }
      return 0;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (args.json) console.log(JSON.stringify({ pass: false, file: path.resolve(args.analyze), error: msg }, null, 2));
      else console.error(`ERROR: ${msg}`);
      return 1;
    }
  }

  let provider: ResolvedProvider;
  try {
    provider = resolveProvider(args.provider);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }

  const model = args.model ?? defaultModel(provider);
  if (args.dryRun) {
    const report = { pass: true, dryRun: true, out: path.resolve(args.out), provider, model, voice: args.voice, direction: args.direction, textChars: args.text.length };
    if (args.json) console.log(JSON.stringify(report, null, 2));
    else console.log(`DRY RUN OK: provider=${provider} model=${model} voice=${args.voice} -> ${report.out}`);
    return 0;
  }

  if (!Bun.which("ffmpeg") || !Bun.which("ffprobe")) {
    console.error("ffmpeg and ffprobe are required on PATH");
    return 2;
  }

  try {
    if (provider === "vertex") await generateVertex(args, model);
    else if (provider === "gemini") await generateGeminiApi(args, model);
    else await generateElevenLabs(args, model);

    const outAbs = path.resolve(args.out);
    const durationSec = Math.round(probeDuration(outAbs) * 1000) / 1000;
    const prosody = analyzeProsody(outAbs);
    const report = { pass: true, out: outAbs, provider, model, voice: args.voice, durationSec, prosody };
    if (args.json) console.log(JSON.stringify(report, null, 2));
    else console.log(`OK: ${outAbs} (${durationSec.toFixed(2)}s, ${provider}/${model}/${args.voice}, pitchStdSt=${prosody.pitchStdSt}, monotoneRisk=${prosody.monotoneRisk})`);
    if (prosody.monotoneRisk) {
      console.error(`WARN: monotoneRisk=true (pitchStdSt=${prosody.pitchStdSt} < 1.2 semitones) — regenerate with a livelier voice or stronger --direction`);
    }
    return 0;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (args.json) console.log(JSON.stringify({ pass: false, provider, model, error: msg }, null, 2));
    else console.error(`ERROR: ${msg}`);
    return 1;
  }
}

process.exit(await main());
