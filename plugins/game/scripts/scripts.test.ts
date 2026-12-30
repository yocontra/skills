import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { deflateSync } from "node:zlib";

// Strip inherited GIT_* vars so `git init` in temp dirs cannot touch the host repo's config.
for (const k of Object.keys(process.env)) {
  if (k.startsWith("GIT_")) delete process.env[k];
}

const HERE = import.meta.dir;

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

function encodeRgbPng(width: number, height: number, rgb: Uint8Array): Uint8Array {
  const stride = width * 3;
  const raw = new Uint8Array(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + stride)] = 0;
    raw.set(rgb.subarray(y * stride, (y + 1) * stride), y * (1 + stride) + 1);
  }
  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, width, false);
  iv.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const idat = new Uint8Array(deflateSync(raw));
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const chunks = [sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", new Uint8Array(0))];
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

function readPngSize(filePath: string): { width: number; height: number } {
  const bytes = readFileSync(filePath);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16, false), height: view.getUint32(20, false) };
}

function fillRect(rgb: Uint8Array, w: number, h: number, x0: number, y0: number, x1: number, y1: number, color: [number, number, number]) {
  const maxY = Math.min(h - 1, y1);
  const maxX = Math.min(w - 1, x1);
  for (let y = Math.max(0, y0); y <= maxY; y++) {
    for (let x = Math.max(0, x0); x <= maxX; x++) {
      const idx = (y * w + x) * 3;
      rgb[idx] = color[0];
      rgb[idx + 1] = color[1];
      rgb[idx + 2] = color[2];
    }
  }
}

function makeFrames(dir: string, kind: "smooth" | "flicker" | "slow" | "ramp" | "pop") {
  const w = 256;
  const h = 192;
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < 12; i++) {
    const rgb = new Uint8Array(w * h * 3);
    const bg: [number, number, number] = kind === "ramp" ? [60 + 9 * i, 60 + 9 * i, 60 + 9 * i] : [60, 80, 100];
    fillRect(rgb, w, h, 0, 0, w - 1, h - 1, bg);
    fillRect(rgb, w, h, 10 + 3 * i, 20, 60 + 3 * i, 60, [200, 180, 90]);
    if (kind === "flicker" && i % 2 === 1) fillRect(rgb, w, h, 130, 70, 150, 90, [230, 230, 230]);
    if (kind === "slow" && i % 4 < 2) fillRect(rgb, w, h, 130, 70, 150, 90, [230, 230, 230]);
    if (kind === "pop" && i >= 4) fillRect(rgb, w, h, 192, 128, 255, 191, [150, 150, 150]);
    writeFileSync(path.join(dir, `${i}.png`), encodeRgbPng(w, h, rgb));
  }
}

function runCmd(cmd: string[], env?: Record<string, string | undefined>) {
  const proc = Bun.spawnSync(cmd, { stdout: "pipe", stderr: "pipe", env: env ?? process.env });
  return { exitCode: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

let tmpDir = "";
beforeEach(() => {
  tmpDir = mkdtempSync(path.join(os.tmpdir(), "game-scripts-"));
});
afterEach(() => {
  rmSync(tmpDir, { recursive: true, force: true });
});

function writeTmp(name: string, text: string): string {
  const p = path.join(tmpDir, name);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, text);
  return p;
}

describe("frame_times.ts", () => {
  const judge = (text: string, ...flags: string[]) => {
    const file = writeTmp("capture", text);
    const res = runCmd(["bun", "run", path.join(HERE, "frame_times.ts"), file, "--json", ...flags]);
    return { res, report: res.stdout ? JSON.parse(res.stdout) : null };
  };

  test("steady vsync passes", () => {
    const { res, report } = judge(JSON.stringify(Array.from({ length: 400 }, (_, i) => (i % 2 ? 16.8 : 16.6))));
    expect(res.exitCode).toBe(0);
    expect(report.pass).toBe(true);
  });

  test("good average with a hitch fails", () => {
    const data = [...Array(600).fill(8.3), 120, ...Array(600).fill(8.3)];
    const { res, report } = judge(JSON.stringify(data));
    expect(res.exitCode).toBe(1);
    expect(report.averageFps).toBeGreaterThan(100);
    expect(report.hitches[0].ms).toBe(120);
  });

  test("steady but slow fails without hitches", () => {
    const { report } = judge(JSON.stringify(Array(300).fill(22.0)));
    expect(report.pass).toBe(false);
    expect(report.hitches).toEqual([]);
  });

  test("PresentMon columns and NA", () => {
    const rows = [
      "Application,MsBetweenPresents,MsCPUBusy,MsGPUTime",
      ...Array(100).fill("game.exe,16.6,5,14"),
      "game.exe,NA,NA,NA",
    ];
    const { report } = judge(rows.join("\n"));
    expect(report.frames).toBe(100);
    expect(report.boundBy).toBe("gpu");
  });

  test("Unreal trailing header is ignored", () => {
    const header = "EVENTS,FrameTime,GameThreadTime,RenderThreadTime,GPUTime";
    const rows = [header, ...Array(60).fill(",16.6,15,6,9"), header, "[HasHeaderRowAtEnd],1"];
    const { report } = judge(rows.join("\n"));
    expect([report.frames, report.boundBy]).toEqual([60, "cpu"]);
  });

  test("rare dropped frames fail", () => {
    const chunk = [...Array(100).fill(16.6), 31];
    const { report } = judge(JSON.stringify(Array(5).fill(chunk).flat()));
    expect(report.hitches.length).toBe(5);
  });

  test("flag with equals and unknown flag", () => {
    const { report } = judge(JSON.stringify(Array(100).fill(16.6)), "--fps=120");
    expect([report.targetFps, report.pass]).toEqual([120, false]);
    const { res } = judge(JSON.stringify(Array(100).fill(16.6)), "--fsp", "120");
    expect(res.exitCode).toBe(2);
  });

  test("several processes need a choice", () => {
    const rows = ["Application,MsBetweenPresents", ...Array(100).fill(["game.exe,16.6", "other.exe,50"]).flat()];
    const first = judge(rows.join("\n"));
    expect(first.res.exitCode).toBe(2);
    expect(first.res.stderr).toContain("other.exe");
    const picked = judge(rows.join("\n"), "--process", "game.exe");
    expect(picked.report.pass).toBe(true);
  });

  test("unknown JSON column names the keys", () => {
    const { res } = judge(JSON.stringify(Array(9).fill({ ms: 16 })), "--column", "x");
    expect(res.exitCode).toBe(2);
    expect(res.stderr).toContain("columns are: ms");
  });

  test("unknown column names the columns", () => {
    const { res } = judge("a,b\n1,2");
    expect(res.exitCode).toBe(2);
    expect(res.stderr).toContain("a, b");
  });
});

describe("native_res_lint.ts", () => {
  const lint = () => {
    const res = runCmd(["bun", "run", path.join(HERE, "native_res_lint.ts"), tmpDir, "--json"]);
    expect([0, 1]).toContain(res.exitCode);
    return JSON.parse(res.stdout);
  };

  test("violations in each engine", () => {
    const cases: Record<string, string> = {
      "a.js": "const dpr = Math.min(window.devicePixelRatio, 2)",
      "a2.js": "const d = devicePixelRatio;\nr.setPixelRatio(Math.min(d, 2))",
      "a3.js": "const d = devicePixelRatio;\nconst e = Math.min(d, 2)",
      "a4.js": "const d = devicePixelRatio > 2 ? 2 : devicePixelRatio",
      "a5.js": "let dpr = devicePixelRatio;\nif (dpr > 2) dpr = 2",
      "a6.js": "class A {\n  #dpr = Math.min(devicePixelRatio, 2)\n}",
      "b.tsx": "<Canvas dpr={[1, 2]}>",
      "Saved/Config/Mac/GameUserSettings.ini": "sg.ResolutionQuality=50",
      "c.js": "renderer.setPixelRatio(1)",
      "Config/DefaultEngine.ini": "r.ScreenPercentage=70",
      "Config/DefaultDeviceProfiles.ini": "+CVars=r.DynamicRes.OperationMode=2",
      "Assets/URP.asset": "  m_RenderScale: 0.8",
      "Assets/HDRP.asset": "  dynamicResolutionSettings:\n    enabled: 1",
      "Assets/A.cs": "asset.renderScale = 0.75f;",
      "Assets/B.cs": "Screen.SetResolution(1280, 720, true);",
      "project.godot": "scaling_3d/scale=0.5",
    };
    for (const [name, text] of Object.entries(cases)) {
      const p = writeTmp(name, text);
      expect(lint().findings.length).toBe(1);
      rmSync(p);
    }
  });

  test("native settings pass", () => {
    writeTmp("a.js", "renderer.setPixelRatio(window.devicePixelRatio)");
    writeTmp("b.js", "const r = new THREE.WebGLRenderer()");
    writeTmp("c.js", "engine.setHardwareScalingLevel(1 / devicePixelRatio)");
    writeTmp("d.js", "const s = Math.min(w, h) * devicePixelRatio");
    writeTmp("e.js", "const dpr = devicePixelRatio;\nconst s = Math.min(a, b) / dpr");
    writeTmp("Source/A.cpp", "S->SetResolutionScaleNormalized(1.0f);");
    writeTmp("Config/DefaultEngine.ini", "r.ScreenPercentage=100");
    writeTmp("Assets/URP.asset", "  m_RenderScale: 1");
    writeTmp("Assets/A.cs", "asset.renderScale = 1.0f;");
    expect(lint().findings.length).toBe(0);
  });

  test("missing pixel ratio is found", () => {
    writeTmp("a.js", "// setPixelRatio(x)\nr = new THREE.WebGLRenderer()");
    expect(lint().findings.length).toBe(1);
  });

  test("fiber default is found", () => {
    writeTmp("a.tsx", "import { Canvas } from '@react-three/fiber'\n<Canvas onCreated={() => {}}>");
    writeTmp("b.tsx", "import { Canvas } from '@react-three/fiber'\n<Canvas dpr={devicePixelRatio}>");
    expect(lint().findings.map((f: { file: string }) => f.file)).toEqual(["a.tsx"]);
  });

  test("comments and dependencies are skipped", () => {
    writeTmp("a.js", "// setPixelRatio(1)");
    writeTmp("node_modules/x/a.js", "renderer.setPixelRatio(1)");
    expect(lint().findings.length).toBe(0);
  });

  test("git ignored output is skipped", () => {
    runCmd(["git", "init", "-q", tmpDir]);
    writeTmp(".gitignore", "out/");
    writeTmp("out/a.js", "renderer.setPixelRatio(1)");
    writeTmp("src/a.js", "renderer.setPixelRatio(1)");
    expect(lint().findings.map((f: { file: string }) => f.file)).toEqual(["src/a.js"]);
  });

  test("only pixel art allows a line", () => {
    writeTmp("a.js", "r.setPixelRatio(1) // native-res-ok: faster");
    expect(lint().findings.length).toBe(1);
    writeTmp("a.js", "r.setPixelRatio(1) // native-res-ok: pixel art");
    const report = lint();
    expect([report.findings.length, report.allowed.length]).toEqual([0, 1]);
  });
});

describe("flicker.ts", () => {
  const scan = (kind: "smooth" | "flicker" | "slow" | "ramp" | "pop") => {
    const frames = path.join(tmpDir, kind);
    makeFrames(frames, kind);
    const out = path.join(tmpDir, `${kind}-out`);
    const res = runCmd(["bun", "run", path.join(HERE, "flicker.ts"), frames, "--out", out]);
    return { res, out };
  };

  test("smooth motion is clean", () => {
    const { res } = scan("smooth");
    expect(res.exitCode).toBe(0);
  });

  test("flicker is located and crops written", () => {
    const { res, out } = scan("flicker");
    expect(res.exitCode).toBe(1);
    expect(res.stdout).toContain("at x=128 y=64");
    expect(existsSync(path.join(out, "flicker-1.png"))).toBe(true);
    expect(readPngSize(path.join(out, "flicker-1.png"))).toEqual({ width: 784, height: 256 });
  });

  test("slow flicker and shell order ramp", () => {
    const slow = scan("slow");
    expect(slow.res.stdout).toContain("at x=128 y=64");
    const rampDir = path.join(tmpDir, "ramp");
    makeFrames(rampDir, "ramp");
    const files = readdirSync(rampDir).sort().map((f) => path.join(rampDir, f));
    const res = runCmd(["bun", "run", path.join(HERE, "flicker.ts"), ...files]);
    expect(res.exitCode).toBe(0);
  });

  test("pop names the frame pair", () => {
    const { res } = scan("pop");
    expect(res.exitCode).toBe(1);
    expect(res.stdout).toContain("at x=192 y=128, 3.png -> 4.png");
  });

  test("too few frames exits 2", () => {
    const res = runCmd(["bun", "run", path.join(HERE, "flicker.ts"), tmpDir]);
    expect(res.exitCode).toBe(2);
  });
});

const hasFfmpeg = Boolean(Bun.which("ffmpeg") && Bun.which("ffprobe"));

describe.skipIf(!hasFfmpeg)("reels_check.ts", () => {
  const makeVideo = (
    name: string,
    opts: { size?: string; duration?: string; videoSrc?: string; audio?: boolean; faststart?: boolean; norm?: boolean } = {},
  ) => {
    const out = path.join(tmpDir, name);
    const size = opts.size ?? "1080x1920";
    const duration = opts.duration ?? "7";
    const src = opts.videoSrc ?? "testsrc";
    const sep = src.includes("=") ? ":" : "=";
    const cmd = ["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "lavfi", "-i", `${src}${sep}size=${size}:rate=30:duration=${duration}`];
    if (opts.audio !== false) {
      cmd.push(
        "-f", "lavfi", "-i", `sine=frequency=440:sample_rate=48000:duration=${duration}`,
        "-af", opts.norm ? "loudnorm=I=-14:TP=-1.5:LRA=11" : "volume=0.5",
        "-c:a", "aac", "-b:a", "128k", "-ar", "48000",
      );
    }
    cmd.push("-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-g", "30");
    if (opts.faststart !== false) cmd.push("-movflags", "+faststart");
    cmd.push(out);
    const res = runCmd(cmd);
    expect(res.exitCode).toBe(0);
    return out;
  };

  test("valid reel passes and writes safe-zone contact sheet", () => {
    const video = makeVideo("good.mp4", { norm: true, videoSrc: "testsrc2" });
    const sheet = path.join(tmpDir, "sheet.png");
    const res = runCmd(["bun", "run", path.join(HERE, "reels_check.ts"), video, "--sheet", sheet, "--json"]);
    expect(res.exitCode).toBe(0);
    const report = JSON.parse(res.stdout);
    expect(report.pass).toBe(true);
    expect(report.faststart).toBe(true);
    expect([report.width, report.height]).toEqual([1080, 1920]);
    expect(existsSync(sheet)).toBe(true);
    const dim = readPngSize(sheet);
    expect(dim.width).toBeGreaterThan(500);
    expect(dim.height).toBe(528);
  }, 120000);

  test("black, wrong aspect, no audio, no faststart fails", () => {
    const video = makeVideo("bad.mp4", { size: "1280x720", duration: "3", videoSrc: "color=c=black", audio: false, faststart: false });
    const res = runCmd(["bun", "run", path.join(HERE, "reels_check.ts"), video, "--json"]);
    expect(res.exitCode).toBe(1);
    const report = JSON.parse(res.stdout);
    const joined = report.errors.join(" | ");
    expect(joined).toContain("portrait");
    expect(joined).toContain("audio");
    expect(joined).toContain("black");
    expect(joined).toContain("faststart");
  }, 60000);
});

describe("aso_lint.ts", () => {
  const lint = (payload: unknown) => {
    const p = writeTmp("meta.json", JSON.stringify(payload));
    const res = runCmd(["bun", "run", path.join(HERE, "aso_lint.ts"), p, "--json"]);
    return { res, report: JSON.parse(res.stdout) };
  };

  test("clean metadata passes", () => {
    const { res, report } = lint({
      ios: {
        "en-US": {
          name: "Beacon: Roguelike Defense",
          subtitle: "Tactical Storm Survival",
          keywords: "lighthouse,tower,wave,offline,cozy,coop,deck,run,strategy",
          promotionalText: "New storm season live with three bosses.",
          primaryCategory: "Games",
        },
        "es-MX": {
          name: "Faro: Defensa de Tormenta",
          subtitle: "Supervivencia Táctica",
          keywords: "oleadas,torre,cooperativo,isla,barco,luz",
        },
      },
      android: {
        "en-US": {
          title: "Beacon: Roguelike Defense",
          shortDescription: "Guard the lighthouse against waves in fast tactical runs.",
          fullDescription: "Build defenses and survive coastal storms.",
          releaseNotes: "Added new storm boss and smoother touch controls.",
        },
      },
    });
    expect(res.exitCode).toBe(0);
    expect(report.pass).toBe(true);
    expect(report.errors).toEqual([]);
  });

  test("catches ios and android violations", () => {
    const stuffed = [...Array(8).fill("dungeon"), ...Array(45).fill("explore")].join(" ");
    const { res, report } = lint({
      ios: {
        "en-US": {
          name: "A Very Long Game Title Exceeding Thirty Chars",
          subtitle: "Long Subtitle Game Name Again",
          keywords: "game, free, best, tower, tower, " + "x".repeat(90),
        },
        "es-MX": { name: "Faro", subtitle: "Defensa", keywords: "tower,ola" },
        "fr-CA": { name: "Phare", subtitle: "Vague", keywords: "ile,mer" },
      },
      android: {
        "en-US": {
          title: "Beacon",
          shortDescription: "x".repeat(85),
          fullDescription: stuffed,
          releaseNotes: "n".repeat(510),
        },
      },
    });
    expect(res.exitCode).toBe(1);
    const errs = report.errors.join(" | ");
    const warns = report.warnings.join(" | ");
    expect(errs).toContain("exceeds limit 30");
    expect(errs).toContain("exceeds limit 100");
    expect(errs).toContain("space after comma");
    expect(errs).toContain('"free"');
    expect(errs).toContain("US cross-localization duplicates");
    expect(errs).toContain("exceeds limit 80");
    expect(errs).toContain("exceeds limit 500");
    expect(warns).toContain("fr-CA");
    expect(warns).toContain("stuffing");
  });

  test("catches locale-code mismatches, Play claims, em dashes, and untranslated copy", () => {
    const { res, report } = lint({
      ios: {
        "en-US": { name: "Beacon", subtitle: "Storm Survival", keywords: "tower,wave", promotionalText: "New boss live." },
        "ja-JP": { name: "Beacon", subtitle: "Storm Survival", keywords: "嵐" },
        "de-DE": { name: "Beacon", subtitle: "Storm Survival", keywords: "sturm", promotionalText: "New boss — live." },
        ru: { name: "Beacon", subtitle: "Storm Survival", keywords: "roguelike,deck", keywordOnly: true },
      },
      android: {
        "en-US": { title: "Beacon", shortDescription: "Guard the lighthouse against storms." },
        "zh-Hans": { title: "灯塔", shortDescription: "Best #1 free game — Play now!" },
      },
    });
    expect(res.exitCode).toBe(1);
    const errs = report.errors.join(" | ");
    const warns = report.warnings.join(" | ");
    expect(errs).toContain('App Store Connect rejects "ja-JP"');
    expect(errs).toContain('Google Play uses "zh-CN"');
    expect(errs).toContain("Play bans promotional claim/CTA");
    expect(warns).toContain("ios.de-DE.subtitle: identical to en-US");
    expect(warns).toContain("em dash");
    expect(warns).not.toContain("ios.ru.subtitle");
  });

  test("supports --dir fastlane metadata layout", () => {
    const metaDir = path.join(tmpDir, "metadata");
    writeTmp("metadata/en-US/name.txt", "Beacon: Defense");
    writeTmp("metadata/en-US/subtitle.txt", "Storm Survival");
    writeTmp("metadata/en-US/keywords.txt", "tower,wave,offline");
    writeTmp("metadata/ru/name.txt", "Lighthouse");
    writeTmp("metadata/ru/subtitle.txt", "Tactical Run");
    writeTmp("metadata/ru/keywords.txt", "roguelike,deck");
    const res = runCmd(["bun", "run", path.join(HERE, "aso_lint.ts"), "--dir", metaDir, "--json"]);
    expect(res.exitCode).toBe(0);
    expect(JSON.parse(res.stdout).warnings.join(" ")).not.toContain("ios.ru.subtitle");
  });

  test("handles brandTokens, ar-SA cross-locale, stopwords, CJK overlap, and soft 'app' warn", () => {
    const { res, report } = lint({
      brandTokens: ["Beacon"],
      ios: {
        "en-US": { name: "Beacon: Ghost Run", subtitle: "Tactical Tower", keywords: "wave,offline,app" },
        "es-MX": { name: "Beacon: Caza de Fantasmas", subtitle: "Torre de Olas", keywords: "oleada,isla" },
        "pt-BR": { name: "Beacon: Caça de Torres", subtitle: "Defesa Sombria", keywords: "batalha,noite" },
        "ar-SA": { name: "Beacon: شبح", subtitle: "برج", keywords: "wave,لعبة" },
        "zh-Hans": { name: "Beacon: 幽灵", subtitle: "塔防", keywords: "鬼屋,消除" },
        "zh-Hant": { name: "Beacon: 幽靈", subtitle: "塔防遊戲", keywords: "鬼屋,益智" },
      },
    });
    expect(res.exitCode).toBe(1);
    const errs = report.errors.join(" | ");
    const warns = report.warnings.join(" | ");
    expect(errs).toContain('ios.ar-SA: US cross-localization duplicates "wave" already indexed in en-US');
    expect(errs).not.toContain('"beacon"');
    expect(errs).not.toContain('"de"');
    expect(errs).not.toContain('"鬼屋"');
    expect(warns).toContain('"app"');
  });
});

describe("flywheel_eval.ts", () => {
  const evaluate = (payload: unknown, ...flags: string[]) => {
    const p = writeTmp("snapshot.json", JSON.stringify(payload));
    const res = runCmd(["bun", "run", path.join(HERE, "flywheel_eval.ts"), p, "--json", ...flags]);
    return { res, report: JSON.parse(res.stdout) };
  };

  test("single verdicts and portfolio ranking", () => {
    const { res, report } = evaluate(
      {
        games: [
          { name: "LoserD1", spend: 500, impressions: 40000, views3s: 12000, thruplays: 2800, clicks: 500, installs: 250, d1Retention: 0.21, d7Retention: 0.05, grossIapRevenue: 50, adRevenue: 40 },
          { name: "EarlyTest", spend: 60, impressions: 10000, views3s: 1800, thruplays: 400, clicks: 90, installs: 40 },
          { name: "HookProblem", spend: 400, impressions: 50000, views3s: 9000, thruplays: 2200, clicks: 400, installs: 200, d1Retention: 0.42, d7Retention: 0.16, grossIapRevenue: 150, adRevenue: 120, creativeBatchesTested: 1 },
          { name: "NearMiss", spend: 800, impressions: 60000, views3s: 21000, thruplays: 5500, clicks: 900, installs: 400, d1Retention: 0.44, d7Retention: 0.18, grossIapRevenue: 400, adRevenue: 260, variableCost: 20 },
          { name: "Winner", spend: 1000, impressions: 80000, views3s: 30000, thruplays: 8000, clicks: 1600, installs: 500, totalInstalls: 650, d1Retention: 0.46, d7Retention: 0.21, grossIapRevenue: 1000, storeFeeRate: 0.15, refunds: 20, adRevenue: 420, variableCost: 30, crashFreeRate: 0.998 },
        ],
      },
      "--require-winner",
    );
    expect(res.exitCode).toBe(0);
    const byName = Object.fromEntries(report.games.map((g: { name: string }) => [g.name, g]));
    expect(report.games[0].name).toBe("Winner");
    expect(byName.Winner.verdict).toBe("SCALE");
    expect(byName.Winner.metrics.netRevenue).toBe(1220);
    expect(byName.Winner.metrics.paidCac).toBe(2);
    expect(byName.Winner.metrics.blendedCac).toBe(1.54);
    expect(byName.NearMiss.verdict).toBe("ITERATE_MONETIZE");
    expect(byName.HookProblem.verdict).toBe("ITERATE_CREATIVE");
    expect(byName.EarlyTest.verdict).toBe("HOLD_NEED_DATA");
    expect(byName.LoserD1.verdict).toBe("KILL");
    expect(report.summary.winners).toEqual(["Winner"]);
    expect(report.summary.losers).toEqual(["LoserD1"]);
  });

  test("require-winner exits nonzero when none", () => {
    const { res } = evaluate({ name: "Slow", spend: 50, installs: 20 }, "--require-winner");
    expect(res.exitCode).toBe(1);
  });
});

describe("posthog_dashboards.ts", () => {
  test("json output contains five dashboards and guardrails", () => {
    const res = runCmd([
      "bun", "run", path.join(HERE, "posthog_dashboards.ts"),
      "--game", "Beacon", "--core-event", "wave_cleared", "--proxy-event", "first_day_wave_two", "--internal-ids", "team_1,bot_2",
    ]);
    expect(res.exitCode).toBe(0);
    const data = JSON.parse(res.stdout);
    expect(data.dashboards.length).toBe(5);
    const allSql = data.dashboards.flatMap((d: { insights: Array<{ query: string }> }) => d.insights.map((i) => i.query)).join("\n");
    expect(allSql).toContain("internal_tester");
    expect(allSql).toContain("distinct_id NOT IN ('team_1', 'bot_2')");
    expect(allSql).toContain("account_day >= 0");
    expect(allSql).toContain("max(toFloat(properties.downloads))");
    expect(allSql).toContain("wave_cleared");
    expect(allSql).toContain("first_day_wave_two");
    expect(allSql).toContain("session_runway_empty");
    expect(allSql).toContain("closes_within_60s_of_runway");
    expect(allSql).toContain("install_attribution_received");
    expect(allSql).toContain("install_attribution_recorded");
    expect(allSql).toContain("'ad_revenue', 'ad_revenue_paid'");
    expect(allSql).toContain("'purchase', 'purchase_completed', 'trial_started'");
    for (const d of data.dashboards as Array<{ insights: Array<{ query: string }> }>) {
      for (const ins of d.insights) {
        expect(ins.query).toContain("timestamp <= now()");
      }
    }
  });

  test("rejects unsafe event name", () => {
    const res = runCmd(["bun", "run", path.join(HERE, "posthog_dashboards.ts"), "--core-event", "bad'; DROP TABLE events;--"]);
    expect(res.exitCode).toBe(2);
  });

  test("emit writes manifest and five files", () => {
    const outDir = path.join(tmpDir, "dashboards");
    const res = runCmd(["bun", "run", path.join(HERE, "posthog_dashboards.ts"), "--emit", outDir]);
    expect(res.exitCode).toBe(0);
    expect(existsSync(path.join(outDir, "dashboards.json"))).toBe(true);
    const individual = readdirSync(outDir).filter((f) => f.endsWith(".json") && f !== "dashboards.json");
    expect(individual.length).toBe(5);
  });

  test("apply dry-run honors POSTHOG_HOST and missing key fails", () => {
    const dry = runCmd(
      ["bun", "run", path.join(HERE, "posthog_dashboards.ts"), "--apply", "--project-id", "123", "--dry-run"],
      { ...process.env, POSTHOG_HOST: "https://eu.posthog.com" },
    );
    expect(dry.exitCode).toBe(0);
    const dryJson = JSON.parse(dry.stdout);
    expect(dryJson.dryRun).toBe(true);
    expect(dryJson.target).toBe("https://eu.posthog.com/api/projects/123");
    const env = { ...process.env };
    delete env.POSTHOG_PERSONAL_API_KEY;
    const missing = runCmd(["bun", "run", path.join(HERE, "posthog_dashboards.ts"), "--apply", "--project-id", "123"], env);
    expect(missing.exitCode).toBe(2);
  });
});

describe("level_validate.ts", () => {
  test("passes reachable pack with fingerprints and rejects unreachable level", () => {
    const good = writeTmp(
      "levels-ok.json",
      JSON.stringify({
        levels: [
          { id: "lvl-1", grid: ["..#..", "..#..", "....."], spawn: [0, 0], goal: [4, 0], difficulty: 1 },
          { id: "lvl-2", nodes: ["a", "b", "c"], edges: [["a", "b"], ["b", "c"]], spawn: "a", goal: "c", difficulty: 3 },
        ],
      }),
    );
    const resOk = runCmd(["bun", "run", path.join(HERE, "level_validate.ts"), good, "--json"]);
    expect(resOk.exitCode).toBe(0);
    expect(Object.keys(JSON.parse(resOk.stdout).fingerprints)).toEqual(["lvl-1", "lvl-2"]);

    const bad = writeTmp(
      "levels-bad.json",
      JSON.stringify({
        levels: [{ id: "lvl-wall", grid: [".#.", ".#.", ".#."], spawn: [0, 0], goal: [2, 2], difficulty: 1 }],
      }),
    );
    const resBad = runCmd(["bun", "run", path.join(HERE, "level_validate.ts"), bad, "--json"]);
    expect(resBad.exitCode).toBe(1);
    expect(JSON.parse(resBad.stdout).errors.join(" ")).toContain("unreachable");
  });
});

describe.skipIf(!hasFfmpeg)("audio_lint.ts", () => {
  test("valid sfx passes and padded sfx fails leading-silence check", () => {
    const okWav = path.join(tmpDir, "ok.wav");
    runCmd(["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=0.3", "-af", "volume=-6dB", okWav]);
    const resOk = runCmd(["bun", "run", path.join(HERE, "audio_lint.ts"), okWav, "--type", "sfx", "--json"]);
    expect(resOk.exitCode).toBe(0);

    const lateWav = path.join(tmpDir, "late.wav");
    runCmd(["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=0.3", "-af", "adelay=80|80,volume=-6dB", lateWav]);
    const resBad = runCmd(["bun", "run", path.join(HERE, "audio_lint.ts"), lateWav, "--type", "sfx", "--json"]);
    expect(resBad.exitCode).toBe(1);
    expect(JSON.parse(resBad.stdout).files[0].errors.join(" ")).toContain("leading silence");
  }, 15000);
});

describe("bundle_budget.ts", () => {
  test("enforces max-mb including first-run downloads manifest", () => {
    const dir = path.join(tmpDir, "bundle");
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "app.bin"), Buffer.alloc(1024 * 1024));
    const manifest = writeTmp("dl.json", JSON.stringify({ totalBytes: 2 * 1024 * 1024 }));
    const pass = runCmd(["bun", "run", path.join(HERE, "bundle_budget.ts"), dir, "--downloads-manifest", manifest, "--max-mb", "5", "--json"]);
    expect(pass.exitCode).toBe(0);
    const fail = runCmd(["bun", "run", path.join(HERE, "bundle_budget.ts"), dir, "--downloads-manifest", manifest, "--max-mb", "2", "--json"]);
    expect(fail.exitCode).toBe(1);
    expect(JSON.parse(fail.stdout).errors.join(" ")).toContain("exceeds 2 MB");
  });
});

describe("sim_stats.ts", () => {
  test("summarizes personas and enforces crash/win/dominant gates", () => {
    const file = writeTmp(
      "runs.jsonl",
      [
        JSON.stringify({ bot: "careful", win: true, crash: false, durationSec: 50, turns: 20, dominantActionShare: 0.4, maxRewardDroughtSec: 12 }),
        JSON.stringify({ bot: "careful", win: true, crash: false, durationSec: 70, turns: 24, dominantActionShare: 0.5, maxRewardDroughtSec: 16 }),
        JSON.stringify({ bot: "random", win: false, crash: true, durationSec: 10, turns: 5, dominantActionShare: 0.9, maxRewardDroughtSec: 10 }),
      ].join("\n"),
    );
    const pass = runCmd(["bun", "run", path.join(HERE, "sim_stats.ts"), file, "--min-careful-win", "0.8", "--json"]);
    expect(pass.exitCode).toBe(0);
    const fail = runCmd(["bun", "run", path.join(HERE, "sim_stats.ts"), file, "--max-crash", "0", "--max-dominant-share", "0.8", "--json"]);
    expect(fail.exitCode).toBe(1);
    const errs = JSON.parse(fail.stdout).errors.join(" | ");
    expect(errs).toContain("crash rate");
    expect(errs).toContain("dominant action share");
  });
});

describe("release_preflight.ts", () => {
  test("catches test keys, version mismatch, debug flags, and missing symbols", () => {
    const plist = writeTmp("Info.plist", "<plist><dict><key>SKAdNetworkItems</key><array></array></dict></plist>");
    const cfg = writeTmp(
      "preflight.json",
      JSON.stringify({
        env: "production",
        version: "1.2.0",
        storeVersion: "1.2.1",
        analyticsVersion: "1.2.0",
        billingKeys: ["test_rc_key"],
        adUnitIds: ["ca-app-pub-3940256099942544/1033173712"],
        debugFlags: { agentClock: true },
        infoPlistPath: plist,
        hasAds: true,
      }),
    );
    const res = runCmd(["bun", "run", path.join(HERE, "release_preflight.ts"), cfg, "--require-symbols", "--json"]);
    expect(res.exitCode).toBe(1);
    const errs = JSON.parse(res.stdout).errors.join(" | ");
    expect(errs).toContain("version mismatch");
    expect(errs).toContain("test billing key");
    expect(errs).toContain("test ad unit ID");
    expect(errs).toContain("agentClock");
    expect(errs).toContain("SKAdNetworkItems");
    expect(errs).toContain("dSYM");
  });
});

describe("ua_guard.ts", () => {
  test("enforces paused <=$10/day drafts and flags live bleed/fatigue", () => {
    const draft = writeTmp(
      "draft.json",
      JSON.stringify({
        adSets: [
          { name: "Bad", status: "ACTIVE", dailyBudgetUsd: 10, creatives: ["h1", "h2", "h3", "h4"], platform: "ios" },
          { name: "Good", status: "PAUSED", dailyBudgetUsd: 10, creatives: ["h1", "h2"], platform: "ios", cppId: "meta-ios" },
        ],
      }),
    );
    const dRes = runCmd(["bun", "run", path.join(HERE, "ua_guard.ts"), "--check-draft", draft, "--json"]);
    expect(dRes.exitCode).toBe(1);
    const dErrs = JSON.parse(dRes.stdout).errors.join(" | ");
    expect(dErrs).toContain("PAUSED");
    expect(dErrs).toContain("starves learning");
    expect(dErrs).toContain("cppId");

    const live = writeTmp(
      "live.json",
      JSON.stringify({
        adSets: [
          { name: "Bleed", spend: 6, installs: 0, impressions: 1000 },
          { name: "Fatigued", spend: 20, installs: 15, impressions: 4000, frequency: 3.1, ipm: 3.75, peakIpm: 8.0 },
        ],
      }),
    );
    const lRes = runCmd(["bun", "run", path.join(HERE, "ua_guard.ts"), "--check-live", live, "--target-cpi", "1.50", "--json"]);
    expect(lRes.exitCode).toBe(1);
    const actions = JSON.parse(lRes.stdout).actions;
    expect(actions[0].action).toBe("PAUSE");
    expect(actions[1].action).toBe("ROTATE_CREATIVE");
  });
});

describe("reconcile_snapshot.ts", () => {
  test("dedups ASC downloads, flags ILRD drift, and preserves cohortAgeDays", () => {
    const raw = writeTmp(
      "raw.json",
      JSON.stringify({
        name: "Beacon",
        cohortAgeDays: 3,
        meta: { spend: 120, impressions: 20000, installs: 80 },
        revenueCat: { grossIapRevenue: 50, refunds: 5 },
        adMobReport: { totalRevenue: 100 },
        ilrd: { cohortRevenue: 60 },
        ascDownloads: [
          { report_date: "2026-12-01", source_type: "App Store search", page_type: "Product Page", territory: "US", device: "iPhone", downloads: 10 },
          { report_date: "2026-12-01", source_type: "App Store search", page_type: "Product Page", territory: "US", device: "iPhone", downloads: 14 },
        ],
        postHog: { d1Retention: 0.41 },
      }),
    );
    const out = path.join(tmpDir, "snap.json");
    const res = runCmd(["bun", "run", path.join(HERE, "reconcile_snapshot.ts"), "--bundle", raw, "--out", out, "--json"]);
    expect(res.exitCode).toBe(0);
    const payload = JSON.parse(res.stdout);
    expect(payload.games[0].ascSettledFirstDownloads).toBe(14);
    expect(payload.games[0].cohortAgeDays).toBe(3);
    expect(payload.warnings.join(" ")).toContain("drifts");

    const evalRes = runCmd(["bun", "run", path.join(HERE, "flywheel_eval.ts"), out, "--json"]);
    expect(evalRes.exitCode).toBe(0);
    expect(JSON.parse(evalRes.stdout).games[0].verdict).toBe("HOLD_NEED_DATA");
  });
});

describe("store_reviews_watch.ts", () => {
  test("flags rating drop and clusters crash/billing complaints", () => {
    const file = writeTmp(
      "reviews.json",
      JSON.stringify([
        { rating: 1, title: "App crash", body: "Instant crash on launch" },
        { rating: 2, title: "Broken", body: "Still a crash after update" },
        { rating: 1, title: "Charged twice", body: "Refund scam subscription" },
        { rating: 5, title: "Love it", body: "Great gameplay" },
      ]),
    );
    const res = runCmd(["bun", "run", path.join(HERE, "store_reviews_watch.ts"), file, "--min-rating", "4.2", "--json"]);
    expect(res.exitCode).toBe(1);
    const report = JSON.parse(res.stdout);
    expect(report.averageRating).toBe(2.25);
    expect(report.alerts.join(" ")).toContain("below threshold");
    expect(report.alerts.join(" ")).toContain("crash");
  });

  test("distinguishes single-version regressions from chronic complaints", () => {
    const file = writeTmp(
      "reviews-versions.json",
      JSON.stringify([
        { rating: 1, version: "1.4.0", title: "Freeze", body: "Game freeze on start" },
        { rating: 1, version: "1.4.0", title: "Crash", body: "Instant crash on level 1" },
        { rating: 2, version: "1.3.0", title: "Ads", body: "Too many ads between rounds" },
        { rating: 2, version: "1.4.0", title: "Ads", body: "Still too many ads" },
        { rating: 5, version: "1.3.0", title: "Great", body: "Fun game" },
      ]),
    );
    const res = runCmd(["bun", "run", path.join(HERE, "store_reviews_watch.ts"), file, "--min-rating", "1.0", "--json"]);
    expect(res.exitCode).toBe(1);
    const report = JSON.parse(res.stdout);
    const crashReg = report.versionRegressions.find((r: { theme: string }) => r.theme === "crash");
    const adsChronic = report.versionRegressions.find((r: { theme: string }) => r.theme === "ads");
    expect(crashReg?.kind).toBe("regression");
    expect(crashReg?.version).toBe("1.4.0");
    expect(adsChronic?.kind).toBe("chronic");
    expect(report.alerts.join(" ")).toContain("version regression: crash concentrated in v1.4.0");
  });
});

describe("pseudo_loc.ts", () => {
  test("transforms JSON and PO catalogs while preserving placeholders and RTL markers", () => {
    const inJson = writeTmp("en.json", JSON.stringify({ title: "Play Now", greeting: "Hi {name}, score %d <b>win</b>" }));
    const outJson = path.join(tmpDir, "qps.json");
    const resJson = runCmd(["bun", "run", path.join(HERE, "pseudo_loc.ts"), inJson, "--expand", "0.35", "--rtl", "--out", outJson, "--json"]);
    expect(resJson.exitCode).toBe(0);
    const meta = JSON.parse(resJson.stdout);
    expect(meta.stringsTransformed).toBe(2);
    expect(meta.placeholdersPreserved).toBe(4);
    const transformed = JSON.parse(readFileSync(outJson, "utf8"));
    expect(transformed.greeting).toContain("{name}");
    expect(transformed.greeting).toContain("%d");
    expect(transformed.greeting).toContain("<b>");
    expect(transformed.greeting).toContain("</b>");
    expect(transformed.title.startsWith("\u202E[")).toBe(true);
    expect(transformed.title.endsWith("]\u202C")).toBe(true);

    const inPo = writeTmp("en.po", 'msgid "Start game"\nmsgstr "Start game"\n');
    const outPo = path.join(tmpDir, "qps.po");
    const resPo = runCmd(["bun", "run", path.join(HERE, "pseudo_loc.ts"), inPo, "--out", outPo, "--json"]);
    expect(resPo.exitCode).toBe(0);
    expect(readFileSync(outPo, "utf8")).toContain('msgstr "[Šţåŕţ');
  });
});

describe("asset_license_audit.ts", () => {
  test("warns on unlicensed fonts, missing provenance ledger, copyleft, and enforces --web-portal-mb", () => {
    const proj = path.join(tmpDir, "proj");
    mkdirSync(path.join(proj, "assets"), { recursive: true });
    writeTmp("proj/assets/hero.ttf", "font-bytes");
    writeTmp("proj/assets/bg.png", "png-bytes");
    writeTmp("proj/package.json", JSON.stringify({ name: "demo", license: "GPL-3.0-only" }));
    const res = runCmd(["bun", "run", path.join(HERE, "asset_license_audit.ts"), proj, "--json"]);
    expect(res.exitCode).toBe(0);
    const r = JSON.parse(res.stdout);
    expect(r.unlicensedFonts).toEqual(["assets/hero.ttf"]);
    expect(r.copyleftFiles).toEqual(["package.json"]);
    expect(r.warnings.join(" ")).toContain("ASSET_LICENSES.md");

    writeTmp("proj/ASSET_LICENSES.md", "# Licenses\n- hero.ttf — SIL OFL 1.1\n");
    writeTmp("proj/package.json", JSON.stringify({ name: "demo", license: "MIT" }));
    const clean = runCmd(["bun", "run", path.join(HERE, "asset_license_audit.ts"), proj, "--strict", "--json"]);
    expect(clean.exitCode).toBe(0);
    expect(JSON.parse(clean.stdout).warnings).toEqual([]);

    const over = runCmd(["bun", "run", path.join(HERE, "asset_license_audit.ts"), proj, "--web-portal-mb", "0.00001", "--json"]);
    expect(over.exitCode).toBe(1);
    expect(JSON.parse(over.stdout).errors.join(" ")).toContain("--web-portal-mb");
  });
});

describe("reels_compose.ts", () => {
  test("rejects still images, bad crops, and spec-dump endLines; separates captionFont from brand title font", () => {
    const icon = writeTmp("icon.png", "png");
    const clip = writeTmp("clip.mp4", "mp4");
    const brandFont = writeTmp("brand.ttf", "ttf");
    const capFont = writeTmp("cap.ttf", "ttf");

    const stillManifest = writeTmp(
      "still.json",
      JSON.stringify({
        title: "Beacon",
        endLine: "60 LEVELS · 12 ROOMS · OFFLINE",
        icon,
        shots: [
          { src: icon, dur: 2 },
          { src: clip, dur: 2, crop: { x: -10, y: 0, w: 600, h: 1000 } },
        ],
      }),
    );
    const bad = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), stillManifest, "--dry-run", "--json"]);
    expect(bad.exitCode).toBe(1);
    const badReport = JSON.parse(bad.stdout);
    expect(badReport.errors.join(" ")).toContain("still image");
    expect(badReport.errors.join(" ")).toContain("feature-spec dump");
    expect(badReport.errors.join(" ")).toContain("crop x/y must be >= 0");

    const smallCropManifest = writeTmp(
      "small-crop.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        shots: [{ src: clip, dur: 2, crop: { x: 10, y: 20, w: 640, h: 1200 } }],
      }),
    );
    const smallCrop = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), smallCropManifest, "--dry-run", "--json"]);
    expect(smallCrop.exitCode).toBe(1);
    expect(JSON.parse(smallCrop.stdout).errors.join(" ")).toContain("below 720px minimum");

    const goodManifest = writeTmp(
      "good.json",
      JSON.stringify({
        title: "Beacon",
        endLine: "Available on iPhone and Android",
        icon,
        font: brandFont,
        shots: [{ src: clip, dur: 2.2, crop: { x: 180, y: 320, w: 1080, h: 1920 }, caption: "Freeze *everything.*" }],
      }),
    );
    const work = path.join(tmpDir, "hf-work");
    const ok = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), goodManifest, "--work-dir", work, "--dry-run", "--json"]);
    expect(ok.exitCode).toBe(0);
    const okReport = JSON.parse(ok.stdout);
    expect(okReport.pass).toBe(true);
    expect(okReport.warnings.join(" ")).not.toContain('both contain "Free"');
    const html = readFileSync(okReport.html, "utf8");
    expect(html).toContain('window.__timelines["main"]');
    expect(html).toContain('<span class="hl">everything.</span>');
    expect(html).toContain("Available on iPhone and Android");
    expect(html).toContain("font-size: 84px; font-weight: 800; font-synthesis: none; line-height: 1.08;");
    expect(html).toContain("text-wrap: balance;");
    expect(html).toContain('font-family: "Avenir Next", "Helvetica Neue", Arial, sans-serif; font-size: 84px;');
    expect(html).toContain('font-family: "Brand", "Avenir Next", "Helvetica Neue", Arial, sans-serif; font-size: 128px;');
    expect(html).not.toContain("-webkit-text-stroke");
    expect(html).toContain(".ov-callout-pill { text-shadow: none; }");
    expect(html).toContain("let size = 84;");
    expect(html).toContain("while (size > 52");
    expect(html).toContain('id="end-cta"');
    expect(html).toContain("Play Free");

    const customCapManifest = writeTmp(
      "custom-cap.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        font: brandFont,
        captionFont: capFont,
        shots: [{ src: clip, dur: 2.2, caption: "Run *now.*" }],
      }),
    );
    const work2 = path.join(tmpDir, "hf-work-2");
    const ok2 = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), customCapManifest, "--work-dir", work2, "--dry-run", "--json"]);
    expect(ok2.exitCode).toBe(0);
    const html2 = readFileSync(JSON.parse(ok2.stdout).html, "utf8");
    expect(html2).toContain('font-family: "CaptionFont"');
    expect(html2).toContain("font-size: 84px; font-weight: 700; font-synthesis: none; line-height: 1.08;");
    expect(html2).toContain('font-family: "Brand"');
  });

  test("v2 emits split-screen, touch hand, ripples, overlays, shakes, subtitles, and warns on formulaic montage", () => {
    const icon = writeTmp("icon2.png", "png");
    const clip = writeTmp("clip2.mp4", "mp4");
    const vo = writeTmp("vo.wav", "wav");

    const dupFreeManifest = writeTmp(
      "dup-free.json",
      JSON.stringify({
        title: "Beacon",
        endLine: "Free on iPhone and Android",
        icon,
        shots: [{ src: clip, dur: 2.0 }],
      }),
    );
    const dupFree = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), dupFreeManifest, "--dry-run", "--json"]);
    expect(dupFree.exitCode).toBe(0);
    expect(JSON.parse(dupFree.stdout).warnings.join(" ")).toContain('both contain "Free"');

    const montageManifest = writeTmp(
      "montage.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        shots: [
          { src: clip, dur: 2, caption: "One" },
          { src: clip, dur: 2, enter: "crossfade", caption: "Two" },
          { src: clip, dur: 2, enter: "crossfade", caption: "Three" },
        ],
      }),
    );
    const montageRes = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), montageManifest, "--dry-run", "--json"]);
    expect(montageRes.exitCode).toBe(0);
    const montageWarns = JSON.parse(montageRes.stdout).warnings.join(" | ");
    expect(montageWarns).toContain("brief.thesis");
    expect(montageWarns).toContain("Formulaic montage");

    const badSplitManifest = writeTmp(
      "bad-split.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        shots: [{ dur: 3, split: { direction: "vertical", first: { src: icon }, second: { src: clip } } }],
      }),
    );
    const badSplit = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), badSplitManifest, "--dry-run", "--json"]);
    expect(badSplit.exitCode).toBe(1);
    expect(JSON.parse(badSplit.stdout).errors.join(" ")).toContain("still image");

    const v2Manifest = writeTmp(
      "v2.json",
      JSON.stringify({
        title: "Beacon",
        ctaText: "Try Now",
        endLine: "Free on iPhone and Android",
        icon,
        brief: { thesis: "Obvious blunder triggers I-can-do-better urge", archetype: "fail-redemption", coreVerb: "tap to freeze" },
        voiceover: { file: vo },
        shots: [
          {
            dur: 3.5,
            split: {
              direction: "vertical",
              first: { src: clip, label: "WAVE 1" },
              second: { src: clip, label: "WAVE 20" },
            },
          },
          { src: clip, dur: 3.5, enter: "whip-up" },
        ],
        cameraMoves: [{ atSec: 4.2, dur: 0.4, scale: 1.08 }],
        shakes: [{ atSec: 5.0, dur: 0.35, intensityPx: 20 }],
        touches: [
          { atSec: 0.5, x: 540, y: 900, action: "appear" },
          { atSec: 1.2, x: 540, y: 900, action: "tap", rippleColor: "#38bdf8" },
          { atSec: 2.0, x: 400, y: 800, action: "drag", toX: 700, toY: 850, dur: 0.5 },
        ],
        overlays: [
          { kind: "header", text: "Can you *save* the door?" },
          { kind: "pill", text: "FULL BUILD", atSec: 3.6, dur: 2.5, x: 90, y: 310 },
          { kind: "stamp", text: "FAIL!", style: "fail", atSec: 2.4, dur: 1.0 },
          { kind: "meter", label: "DOOR HP", atSec: 0.4, dur: 2.8, fromPct: 100, toPct: 15 },
        ],
        subtitles: [{ startSec: 0.3, endSec: 2.0, text: "Watch how fast it *crumbles*" }],
      }),
    );
    const work = path.join(tmpDir, "hf-v2");
    const ok = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), v2Manifest, "--work-dir", work, "--dry-run", "--json"]);
    expect(ok.exitCode).toBe(0);
    const html = readFileSync(JSON.parse(ok.stdout).html, "utf8");
    expect(html).toContain('id="stage-wrap"');
    expect(html).toContain('id="stage"');
    expect(html).toContain('class="clip split-shot"');
    expect(html).toContain("WAVE 1");
    expect(html).toContain("WAVE 20");
    expect(html).toContain('id="touch-hand"');
    expect(html).toContain("cursor-dot");
    expect(html).not.toContain("<svg viewBox=\"0 0 96 112\"");
    expect(html).toContain('id="ripple-0"');
    expect(html).toContain('id="ov-header-0"');
    expect(html).toContain('id="ov-pill-1"');
    expect(html).toContain('id="ov-stamp-2"');
    expect(html).toContain('data-layout-allow-occlusion="true"');
    expect(html).toContain('id="flash-2"');
    expect(html).toContain('id="ov-meter-3"');
    expect(html).toContain('id="sub-0"');
    expect(html).toContain('id="end-halo"');
    expect(html).toContain('id="end-ring"');
    expect(html).toContain('id="end-badges"');
    expect(html).toContain("App Store");
    expect(html).toContain("Google Play");
    expect(html).toContain('id="cta-sheen"');
    expect(html).toContain("vo-sub-clean");
    expect(html).not.toContain("paint-order: stroke fill;");
    expect(html).not.toContain("-webkit-text-stroke");
    expect(html).toContain("Try Now");
    expect(html).toContain('tl.fromTo("#s1", { y: 1920, opacity: 1 }');

    const pillSubManifest = writeTmp(
      "pill-sub.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        subtitleStyle: "pill",
        voiceovers: [{ file: vo, atSec: 0.2 }, { file: vo, atSec: 1.4 }],
        shots: [{ src: clip, dur: 2.5 }],
        cameraMoves: [{ atSec: 0.5, dur: 0.4, scale: 1.0, x: 120, y: 140 }],
        subtitles: [{ startSec: 0.2, endSec: 1.2, text: "Top *line*", y: 340 }],
      }),
    );
    const workPill = path.join(tmpDir, "hf-pill");
    const okPill = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), pillSubManifest, "--work-dir", workPill, "--dry-run", "--json"]);
    expect(okPill.exitCode).toBe(0);
    const htmlPill = readFileSync(JSON.parse(okPill.stdout).html, "utf8");
    expect(htmlPill).toContain("vo-sub-pill");
    expect(htmlPill).toContain("top:340px");
    expect(htmlPill).toContain('x: 0, y: 0, duration: 0.400');

    const safeManifest = writeTmp(
      "safe.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        safeFrame: true,
        cursorStyle: "hand",
        shots: [{ src: clip, dur: 2.5 }],
        touches: [{ atSec: 0.5, x: 500, y: 780, action: "tap" }],
      }),
    );
    const workSafe = path.join(tmpDir, "hf-safe");
    const okSafe = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), safeManifest, "--work-dir", workSafe, "--dry-run", "--json"]);
    expect(okSafe.exitCode).toBe(0);
    const htmlSafe = readFileSync(JSON.parse(okSafe.stdout).html, "utf8");
    expect(htmlSafe).toContain("width: 856px; height: 856px; border-radius: 36px;");
    expect(htmlSafe).toContain('id="bg-stage"');
    expect(htmlSafe).toContain("cursor-hand");
    expect(htmlSafe).toContain('<svg viewBox="0 0 96 112"');

    const v24Manifest = writeTmp(
      "v24.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        shots: [{ src: clip, dur: 3.0 }],
        overlays: [{ kind: "stamp", text: "WAVE CLEARED!", style: "win", atSec: 1.5, dur: 1.2 }],
        subtitles: [{ startSec: 1.7, endSec: 2.6, text: "Wave cleared!" }],
        callouts: [
          { atSec: 0.6, dur: 0.8, x: 320, y: 680, text: "+100", color: "#fde047" },
          { atSec: 1.1, dur: 0.9, x: 520, y: 620, text: "x3 COMBO!", color: "#fff", bg: "#059669" },
        ],
      }),
    );
    const workV24 = path.join(tmpDir, "hf-v24");
    const okV24 = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), v24Manifest, "--work-dir", workV24, "--dry-run", "--json"]);
    expect(okV24.exitCode).toBe(0);
    const v24Report = JSON.parse(okV24.stdout);
    expect(v24Report.warnings.join(" ")).toContain("duplicates overlapping stamp");
    const htmlV24 = readFileSync(v24Report.html, "utf8");
    expect(htmlV24).toContain("#touch-layer { position: absolute; inset: 0; width: 1080px; height: 1920px; z-index: 60;");
    expect(htmlV24.indexOf('id="touch-layer"')).toBeGreaterThan(htmlV24.indexOf('id="ov-callout-1"'));
    expect(htmlV24).toContain('id="end-particles"');
    expect(htmlV24).toContain('id="end-p-0"');
    expect(htmlV24).toContain('document.querySelectorAll(".ov-stamp")');
    expect(htmlV24).toContain('id="ov-callout-0"');
    expect(htmlV24).toContain('id="ov-callout-1"');
    expect(htmlV24).toContain("left: 160px; width: 760px; z-index: 55;");

    const v25Manifest = writeTmp(
      "v25.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        storeBadges: "ios",
        rewardCard: {
          atSec: 1.5,
          dur: 1.4,
          image: icon,
          badge: "LEGENDARY",
          title: "Hollow Wraith",
          subtitle: "Broadway & 32nd St",
          stat: "+250 ECTO",
          accent: "#34d399",
        },
        shots: [{ src: clip, dur: 3.0 }],
      }),
    );
    const workV25 = path.join(tmpDir, "hf-v25");
    const okV25 = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), v25Manifest, "--work-dir", workV25, "--dry-run", "--json"]);
    expect(okV25.exitCode).toBe(0);
    const htmlV25 = readFileSync(JSON.parse(okV25.stdout).html, "utf8");
    expect(htmlV25).toContain('id="reward-card-wrap"');
    expect(htmlV25).toContain("Hollow Wraith");
    expect(htmlV25).toContain("+250 ECTO");
    expect(htmlV25).toContain("rotation: -2.2");
    expect(htmlV25).toContain('tl.fromTo(".rc-stat"');
    expect(htmlV25).toContain("rgba(255,255,255,0.68)");
    expect(htmlV25).toContain("Download on the");
    expect(htmlV25).not.toContain("GET IT ON");
    expect(htmlV25).toContain("0 0 0 4px var(--accent)");

    const holdManifest = writeTmp(
      "hold.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        shots: [{ src: clip, dur: 3.0 }],
        touches: [{ atSec: 0.5, x: 540, y: 900, action: "hold", dur: 1.8, rippleColor: "#34d399" }],
      }),
    );
    const workHold = path.join(tmpDir, "hf-hold");
    const okHold = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), holdManifest, "--work-dir", workHold, "--dry-run", "--json"]);
    expect(okHold.exitCode).toBe(0);
    const htmlHold = readFileSync(JSON.parse(okHold.stdout).html, "utf8");
    expect(htmlHold).toContain('id="ripple-0"');
    expect(htmlHold).toContain("scale: 1.95, opacity: 0.18");
    expect(htmlHold).toContain('id="end-flash"');
    expect(htmlHold).toContain('id="cta-ring"');
    expect(htmlHold).toContain("left:48px;");
    expect(htmlHold).toContain("left:992px;");

    const v27Manifest = writeTmp(
      "v27.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        shots: [{ src: clip, dur: 4.0 }],
        beacons: [{ atSec: 0.4, dur: 2.0, x: 540, y: 860, color: "#34d399", radiusPx: 70, pillar: true }],
        dock: {
          atSec: 0.2,
          dur: 3.0,
          y: 1090,
          cards: [
            { label: "FROST", cost: "65G", color: "#38bdf8", activeAtSec: 0.6, spentAtSec: 1.3 },
            { label: "FLAME", cost: "60G", color: "#f97316", activeAtSec: 1.5, spentAtSec: 2.2 },
          ],
        },
      }),
    );
    const workV27 = path.join(tmpDir, "hf-v27");
    const okV27 = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), v27Manifest, "--work-dir", workV27, "--dry-run", "--json"]);
    expect(okV27.exitCode).toBe(0);
    const htmlV27 = readFileSync(JSON.parse(okV27.stdout).html, "utf8");
    expect(htmlV27).toContain('id="ov-beacon-0"');
    expect(htmlV27).toContain("beacon-pillar");
    expect(htmlV27).toContain('id="ui-dock"');
    expect(htmlV27).toContain("FROST");
    expect(htmlV27).toContain("65G");
    expect(htmlV27).toContain("FLAME");
    expect(htmlV27).not.toContain('id="end-cta-tap"');

    const v28Manifest = writeTmp(
      "v28.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        endCtaTap: true,
        shots: [{ src: clip, dur: 4.0 }],
        overlays: [
          { kind: "stamp", text: "FAIL!", style: "fail", atSec: 0.5, dur: 1.0, y: 970 },
          { kind: "meter", label: "HOLD TO SEAL", atSec: 1.8, dur: 1.8, fromPct: 0, toPct: 100 },
        ],
        subtitles: [
          { startSec: 0.6, endSec: 1.4, text: "Wrong move!", y: 1050 },
          { startSec: 2.0, endSec: 3.2, text: "Hold to seal!" },
        ],
      }),
    );
    const workV28 = path.join(tmpDir, "hf-v28");
    const okV28 = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), v28Manifest, "--work-dir", workV28, "--dry-run", "--json"]);
    expect(okV28.exitCode).toBe(0);
    const v28Report = JSON.parse(okV28.stdout);
    const v28Warns = v28Report.warnings.join(" | ");
    expect(v28Warns).toContain("overlaps vertically with stamp");
    expect(v28Warns).toContain("duplicates overlapping meter label");
    const htmlV28 = readFileSync(v28Report.html, "utf8");
    expect(htmlV28).toContain("rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.38) 40%, rgba(255,255,255,0) 76%");
    expect(htmlV28).toContain('tl.to("#stage-wrap", { scale: 1.07, opacity: 0, duration: 0.16');
    expect(htmlV28).toContain('id="end-cta-tap"');
    expect(htmlV28).toContain('id="end-cta-ripple"');
    expect(htmlV28).toContain("left:684px");
    expect(htmlV28).toContain("x: 736, y: 978");

    const wmPath = writeTmp("wordmark.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"></svg>');
    const voPath = writeTmp("vo.mp3", "stub");
    const v29Manifest = writeTmp(
      "v29.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        endWordmark: wmPath,
        voiceovers: [{ file: voPath, atSec: 0.2 }],
        hudAvoidY: [[180, 320]],
        shots: [{ src: clip, dur: 4.0 }],
        overlays: [{ kind: "meter", label: "HP", atSec: 0.5, dur: 2.0, fromPct: 100, toPct: 40, y: 500 }],
        subtitles: [
          { startSec: 0.2, endSec: 1.0, text: "Top bar text", y: 240 },
          { startSec: 0.8, endSec: 1.8, text: "Meter text", y: 560 },
        ],
      }),
    );
    const workV29 = path.join(tmpDir, "hf-v29");
    const okV29 = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), v29Manifest, "--work-dir", workV29, "--dry-run", "--json"]);
    expect(okV29.exitCode).toBe(0);
    const v29Report = JSON.parse(okV29.stdout);
    const v29Warns = v29Report.warnings.join(" | ");
    expect(v29Warns).toContain("hudAvoidY band");
    expect(v29Warns).toContain("collides vertically with meter");
    expect(v29Warns).toContain("outside the 8-15s Reels target");
    const htmlV29 = readFileSync(v29Report.html, "utf8");
    expect(htmlV29).toContain('src="wordmark.svg"');
  }, 30000);

  test("renders atSec<=0.05 overlays, dock, and subtitles visible on frame 0 with crisp contrast and larger end card", () => {
    const clip = path.join(tmpDir, "f0.mp4");
    expect(
      runCmd(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=6.0", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", clip]).exitCode,
    ).toBe(0);
    const icon = path.join(tmpDir, "f0_icon.png");
    runCmd(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0x10b981:s=256x256:d=1", "-frames:v", "1", icon]);
    const manifest = writeTmp(
      "f0.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        subtitleStyle: "pill",
        endTransition: "crossfade",
        shots: [{ src: clip, dur: 6.0 }],
        dock: { atSec: 0, dur: 2.0, cards: [{ label: "FROST", cost: "65G" }] },
        overlays: [
          { kind: "pill", text: "180G", atSec: 0, dur: 1.5, x: 908, y: 274, align: "right" },
          { kind: "pill", text: "115G", atSec: 1.5, dur: 1.5, x: 908, y: 274, align: "right" },
          { kind: "meter", label: "HP", atSec: 0, dur: 3.0, fromPct: 100, toPct: 50, y: 340 },
        ],
        subtitles: [{ startSec: 0.02, endSec: 2.0, text: "Hook now!", y: 520 }],
      }),
    );
    const work = path.join(tmpDir, "hf-f0");
    const res = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), manifest, "--work-dir", work, "--dry-run", "--json"]);
    expect(res.exitCode).toBe(0);
    const html = readFileSync(JSON.parse(res.stdout).html, "utf8");
    expect(html).toContain('tl.set("#ov-pill-0", { scale: 1, opacity: 1 }, 0);');
    expect(html).toContain('tl.set("#ov-pill-0", { opacity: 0 }, 1.500);');
    expect(html).toContain('tl.set("#ov-pill-1", { opacity: 1, scale: 1.08 }, 1.500);');
    expect(html).toContain("right:172px;top:274px");
    expect(html).toContain('tl.set("#ov-meter-2", { opacity: 1, y: 0 }, 0);');
    expect(html).toContain('tl.set("#ui-dock", { opacity: 1, y: 0 }, 0);');
    expect(html).toContain('tl.set("#sub-0", { opacity: 1, y: 0, scale: 1 }, 0);');
    expect(html).toContain("rgba(14,16,28,0.94)");
    expect(html).toContain("duration: 0.20");
    expect(html).toContain("width: 280px; height: 280px;");
    expect(html).toContain("width: 520px; top: 924px; height: 108px;");
    const src = readFileSync(path.join(HERE, "reels_compose.ts"), "utf8");
    expect(src).toContain("eq=brightness=-0.03:saturation=1.42");
  }, 30000);

  test("supports calloutStyle display font and smooth non-wobbling end-icon float", () => {
    const shotA = path.join(tmpDir, "callout_disp.mp4");
    const audio = path.join(tmpDir, "callout_disp.wav");
    const icon = path.join(tmpDir, "callout_icon.png");
    expect(runCmd(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=4.0", "-c:v", "libx264", "-pix_fmt", "yuv420p", shotA]).exitCode).toBe(0);
    expect(runCmd(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=6.5", "-ar", "48000", "-ac", "1", audio]).exitCode).toBe(0);
    expect(runCmd(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=purple:s=256x256:d=1", "-frames:v", "1", icon]).exitCode).toBe(0);

    const manifest = path.join(tmpDir, "callout_disp.json");
    writeFileSync(
      manifest,
      JSON.stringify({
        title: "Mystic Hall",
        endLine: "Crisp contrast.",
        calloutStyle: "display",
        icon,
        audio,
        endCardDur: 2.5,
        shots: [{ src: shotA, start: 0, dur: 4.0 }],
        callouts: [
          { atSec: 0.5, dur: 0.8, x: 400, y: 700, text: "MEGA!" },
          { atSec: 1.5, dur: 0.8, x: 400, y: 700, text: "+50", bg: "#111827" },
        ],
      }),
    );
    const work = path.join(tmpDir, "hf-disp");
    const res = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), manifest, "--work-dir", work, "--dry-run", "--json"]);
    expect(res.exitCode).toBe(0);
    const html = readFileSync(JSON.parse(res.stdout).html, "utf8");
    expect(html).toContain("ov-callout-display");
    expect(html).toContain(".ov-callout-display { font-family:");
    expect(html).toMatch(/id="ov-callout-0" class="clip ov-callout ov-callout-display"/);
    expect(html).toMatch(/id="ov-callout-1" class="clip ov-callout ov-callout-pill"/);
    expect(html).toContain('tl.to("#end-icon", { y: -14, rotation: 0, duration: 0.54');
    expect(html).not.toContain('tl.to("#end-icon", { y: -24, rotation: -4');
    expect(html).toContain("box-shadow: 0 0 36px");
    expect(html).toContain("color: #ffffff; text-shadow: 0 3px 16px rgba(0,0,0,0.85);");
  }, 25000);
});

describe("tts_generate.ts", () => {
  test("validates args and resolves provider cleanly on --dry-run without leaking secrets", () => {
    const out = path.join(tmpDir, "vo.mp3");
    const bad = runCmd(["bun", "run", path.join(HERE, "tts_generate.ts"), "--out", "vo.wav", "--text", "Hi"]);
    expect(bad.exitCode).toBe(2);
    expect(bad.stderr).toContain(".mp3");

    const env = { ...process.env, GEMINI_API_KEY: "dummy-test-key" };
    delete env.GOOGLE_VERTEX_PROJECT;
    delete env.GOOGLE_VERTEX_SA_B64;
    delete env.ELEVENLABS_API_KEY;
    const dry = runCmd(
      ["bun", "run", path.join(HERE, "tts_generate.ts"), "--out", out, "--text", "Watch this!", "--voice", "Puck", "--provider", "gemini", "--dry-run", "--json"],
      env,
    );
    expect(dry.exitCode).toBe(0);
    expect(dry.stdout).not.toContain("dummy-test-key");
    const report = JSON.parse(dry.stdout);
    expect(report.pass).toBe(true);
    expect(report.provider).toBe("gemini");
    expect(report.voice).toBe("Puck");
    expect(report.direction).toContain("never monotone");

    const flatDir = runCmd(["bun", "run", path.join(HERE, "tts_generate.ts"), "--out", out, "--text", "Hi", "--direction", "monotone flat voice", "--provider", "gemini", "--dry-run"], env);
    expect(flatDir.exitCode).toBe(2);
    expect(flatDir.stderr).toContain("flat delivery");

    const negatedDir = runCmd(["bun", "run", path.join(HERE, "tts_generate.ts"), "--out", out, "--text", "Hi", "--direction", "Energetic, never monotone, flat, or robotic", "--provider", "gemini", "--dry-run"], env);
    expect(negatedDir.exitCode).toBe(0);

    // Analyze synthetic flat-pitch vs pitch-modulated MP3 files
    const flatMp3 = path.join(tmpDir, "vo_flat.mp3");
    const exprMp3 = path.join(tmpDir, "vo_expr.mp3");
    expect(
      runCmd(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=180:duration=1.2", "-ar", "48000", "-ac", "1", "-c:a", "libmp3lame", flatMp3]).exitCode,
    ).toBe(0);
    expect(
      runCmd([
        "ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "lavfi",
        "-i", "aevalsrc=0.6*sin(2*PI*(180*t+30*sin(2*PI*2.2*t))):s=48000:d=1.2",
        "-c:a", "libmp3lame", exprMp3,
      ]).exitCode,
    ).toBe(0);

    const flatCheck = runCmd(["bun", "run", path.join(HERE, "tts_generate.ts"), "--analyze", flatMp3, "--json"]);
    expect(flatCheck.exitCode).toBe(0);
    const flatProsody = JSON.parse(flatCheck.stdout).prosody;
    expect(flatProsody.monotoneRisk).toBe(true);

    const exprCheck = runCmd(["bun", "run", path.join(HERE, "tts_generate.ts"), "--analyze", exprMp3, "--json"]);
    expect(exprCheck.exitCode).toBe(0);
    const exprProsody = JSON.parse(exprCheck.stdout).prosody;
    expect(exprProsody.monotoneRisk).toBe(false);
    expect(exprProsody.pitchStdSt).toBeGreaterThan(1.5);
  });
});

describe("service_check.ts", () => {
  test("prints usage on --help and validates bad input", () => {
    const help = runCmd(["bun", "run", path.join(HERE, "service_check.ts"), "--help"]);
    expect(help.exitCode).toBe(0);
    expect(help.stdout).toContain("GAMES.json");

    const missing = runCmd(["bun", "run", path.join(HERE, "service_check.ts"), path.join(tmpDir, "nope.json")]);
    expect(missing.exitCode).toBe(2);
  });

  test("extractVisibleText strips script, style, and canvas content", async () => {
    const { extractVisibleText } = await import("./service_check.ts");
    const canvasOnly = "<html><head><style>body{margin:0}</style><script>console.log('hi')</script></head><body><canvas>Fallback</canvas></body></html>";
    expect(extractVisibleText(canvasOnly)).toBe("");

    const realPage = "<html><body><h1>My Game</h1><p>A cozy puzzle game for iOS and Android players.</p><canvas></canvas></body></html>";
    expect(extractVisibleText(realPage)).toContain("My Game");
  });

  test("runs multi-game table with mocked HTTP, /oneTimeProducts, PostHog, and browserChecks", async () => {
    const { runServiceChecks, formatMarkdownTable } = await import("./service_check.ts");
    const seenUrls: string[] = [];
    const seenMethods: string[] = [];
    const mockFetch = async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? "GET").toUpperCase();
      seenUrls.push(url);
      seenMethods.push(`${method} ${url}`);
      if (url === "https://good.example.com/about.html") {
        return new Response(
          "<html><body><h1>Good Game</h1><p>Good Game is a cozy haunted sorting puzzle adventure built for phones, tablets, and TV.</p></body></html>",
        );
      }
      if (url === "https://thin.example.com") {
        return new Response("<html><body><h1>Thin Game</h1></body></html>");
      }
      if (url.endsWith("/app-ads.txt")) {
        return new Response("google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
      }
      // Legal fallback: bare /privacy returns 404, /privacy.html returns 200
      if (url === "https://good.example.com/privacy") {
        return new Response("not found", { status: 404 });
      }
      if (url.includes("/privacy.html") || url.includes("/terms") || url.includes("/support")) {
        return new Response("ok");
      }
      // ASC checks
      if (url.includes("/appStoreVersions")) {
        return Response.json({
          data: [
            {
              attributes: { versionString: "1.0.2", appStoreState: "READY_FOR_SALE" },
              relationships: { build: { data: { id: "b1" } } },
            },
          ],
          included: [{ id: "b1", type: "builds", attributes: { version: "42" } }],
        });
      }
      if (url.includes("/inAppPurchasesV2")) {
        return Response.json({ data: [{ attributes: { productId: "pro", state: "APPROVED" } }] });
      }
      if (url.endsWith("/appCustomProductPages")) {
        return Response.json({ data: [{ id: "cpp1", attributes: { name: "meta-ios" } }] });
      }
      if (url.includes("/appCustomProductPages/cpp1/appCustomProductPageVersions")) {
        return Response.json({
          data: [{ id: "v1", attributes: { state: "APPROVED" } }],
          included: [
            {
              id: "loc1",
              type: "appCustomProductPageLocalizations",
              attributes: { locale: "en-US", promotionalText: "Play now!" },
            },
          ],
        });
      }
      if (url.includes("/appCustomProductPageLocalizations/loc1/appScreenshotSets")) {
        return Response.json({
          data: [{ id: "s1" }],
          included: [{ type: "appScreenshots" }, { type: "appScreenshots" }],
        });
      }
      if (url.includes("/analyticsReportRequests")) {
        return Response.json({ data: [{ attributes: { accessType: "ONGOING" } }] });
      }
      if (url.includes("/betaGroups")) {
        return Response.json({ data: [{ id: "bg1" }] });
      }
      // Play checks
      if (url.includes("/oneTimeProducts")) {
        return Response.json({ oneTimeProducts: [{ productId: "pro" }] });
      }
      if (url.endsWith("/edits") && method === "POST") {
        return Response.json({ id: "edit1" });
      }
      if (url.endsWith("/edits/edit1") && method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      if (url.endsWith("/edits/edit1/tracks")) {
        return Response.json({
          tracks: [{ track: "production", releases: [{ versionCodes: ["12"] }] }],
        });
      }
      if (url.endsWith("/edits/edit1/listings")) {
        return Response.json({ listings: [{ language: "en-US" }] });
      }
      if (url.includes("/edits/edit1/listings/en-US/phoneScreenshots")) {
        return Response.json({ images: [{ id: "i1" }, { id: "i2" }] });
      }
      if (url.includes("/edits/edit1/listings/en-US/")) {
        return Response.json({ images: [] });
      }
      if (url.includes("/achievements")) {
        return Response.json({ items: [{ id: "ach1" }] });
      }
      if (url.includes("/api/projects/")) {
        return Response.json({
          results: [
            ["install_attribution_received", 5],
            ["first_play", 20],
            ["ad_revenue", 12],
            ["ad_load_failed", 2],
            ["purchase", 1],
            ["app_downloads_total_reported", 30],
          ],
        });
      }
      return new Response("not found", { status: 404 });
    };

    const report = await runServiceChecks(
      [
        {
          name: "Good Game",
          repo: "org/good-game",
          domain: "good.example.com",
          homePath: "/about.html",
          admobPublisherId: "pub-1234567890123456",
          ascAppId: "123",
          ascCppName: "meta-ios",
          packageName: "com.example.good",
          playGamesAppId: "111",
          posthogProjectId: "999",
          requiredVars: ["APP_ID"],
          requiredSecrets: ["KEY_A"],
          browserChecks: { revenuecat: "pass", admob: "pending" },
        },
        {
          name: "Thin Game",
          repo: "org/thin-game",
          domain: "thin.example.com",
          admobPublisherId: "pub-9999999999999999",
          browserChecks: { meta: "fail" },
        },
      ],
      {
        fetchFn: mockFetch,
        ghListFn: async (kind) => (kind === "variable" ? ["APP_ID"] : ["KEY_A"]),
        env: {
          GOOGLE_PLAY_ACCESS_TOKEN: "tok",
          POSTHOG_PERSONAL_API_KEY: "phk",
        },
      },
    );

    expect(seenUrls.some((u) => u.includes("/oneTimeProducts"))).toBe(true);
    expect(seenUrls.some((u) => u.includes("/inappproducts"))).toBe(false);
    expect(seenMethods.some((m) => m === "DELETE https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.example.good/edits/edit1")).toBe(true);
    expect(report.pass).toBe(false);
    expect(report.failures.some((f) => f.game === "Thin Game" && f.check.includes("homepage"))).toBe(true);
    expect(report.failures.some((f) => f.game === "Thin Game" && f.check.includes("app-ads.txt"))).toBe(true);
    expect(report.failures.some((f) => f.game === "Thin Game" && f.check.includes("Meta"))).toBe(true);
    expect(report.failures.some((f) => f.game === "Good Game")).toBe(false);
    const tracksRow = report.rows.find((r) => r.key === "play_tracks");
    expect(tracksRow?.cells["Good Game"]?.detail).toContain("production:[12]");
    const imgsRow = report.rows.find((r) => r.key === "play_images");
    expect(imgsRow?.cells["Good Game"]?.detail).toContain("phoneScreenshots:2");

    const md = formatMarkdownTable(report);
    expect(md).toContain("| Check | Good Game | Thin Game |");
    expect(md).toContain("PASS");
    expect(md).toContain("BROWSER");
  });

  test("ASC version+build and deep CPP checks detect empty promo or 0 screenshots", async () => {
    const { runServiceChecks } = await import("./service_check.ts");
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey));
    const b64 = Buffer.from(pkcs8).toString("base64");
    const pemHeader = ["-----BEGIN", "PRIVATE", "KEY-----"].join(" ");
    const pemFooter = ["-----END", "PRIVATE", "KEY-----"].join(" ");
    const pem = `${pemHeader}\n${b64}\n${pemFooter}`;
    const runWithCpp = async (promo: string, shotCount: number) =>
      runServiceChecks(
        [{ name: "G", ascAppId: "123", ascCppName: "meta-ios" }],
        {
          env: { ASC_KEY_ID: "K1", ASC_ISSUER_ID: "I1", ASC_PRIVATE_KEY: pem },
          fetchFn: async (input) => {
            const url = String(input);
            if (url.includes("/appStoreVersions")) {
              return Response.json({
                data: [{ attributes: { versionString: "1.2.0", appStoreState: "PREPARE_FOR_SUBMISSION" }, relationships: { build: { data: { id: "b9" } } } }],
                included: [{ id: "b9", type: "builds", attributes: { version: "99" } }],
              });
            }
            if (url.includes("/inAppPurchasesV2")) return Response.json({ data: [] });
            if (url.endsWith("/appCustomProductPages")) return Response.json({ data: [{ id: "c1", attributes: { name: "meta-ios" } }] });
            if (url.includes("/appCustomProductPageVersions")) {
              return Response.json({
                data: [{ id: "v1", attributes: { state: "APPROVED" } }],
                included: [{ id: "l1", type: "appCustomProductPageLocalizations", attributes: { locale: "en-US", promotionalText: promo } }],
              });
            }
            if (url.includes("/appScreenshotSets")) {
              return Response.json({ data: [], included: Array.from({ length: shotCount }, () => ({ type: "appScreenshots" })) });
            }
            if (url.includes("/analyticsReportRequests")) return Response.json({ data: [{ attributes: { accessType: "ONGOING" } }] });
            if (url.includes("/betaGroups")) return Response.json({ data: [{ id: "bg1" }] });
            return new Response("nf", { status: 404 });
          },
        },
      );

    const good = await runWithCpp("Try free!", 3);
    expect(good.rows.find((r) => r.key === "asc_version")?.cells.G?.detail).toContain("1.2.0 PREPARE_FOR_SUBMISSION (build 99)");
    expect(good.rows.find((r) => r.key === "asc_cpp")?.cells.G?.status).toBe("PASS");
    expect(good.rows.find((r) => r.key === "asc_cpp")?.cells.G?.detail).toContain("3 shot(s)");

    const bad = await runWithCpp("", 0);
    expect(bad.rows.find((r) => r.key === "asc_cpp")?.cells.G?.status).toBe("FAIL");
    expect(bad.rows.find((r) => r.key === "asc_cpp")?.cells.G?.detail).toContain("1 empty promo, 0 shot(s)");
  });

  test("offline mode emits SKIP without network calls and exits 0", () => {
    const cfg = path.join(tmpDir, "games.json");
    writeFileSync(
      cfg,
      JSON.stringify({
        games: [{ name: "Demo", domain: "demo.example.com", browserChecks: { revenuecat: "pending" } }],
      }),
    );
    const res = runCmd(["bun", "run", path.join(HERE, "service_check.ts"), cfg, "--offline", "--json"]);
    expect(res.exitCode).toBe(0);
    const parsed = JSON.parse(res.stdout);
    expect(parsed.pass).toBe(true);
    expect(parsed.rows.some((r: { key: string; cells: Record<string, { status: string }> }) => r.key === "web_homepage" && r.cells.Demo.status === "SKIP")).toBe(true);
    expect(parsed.rows.some((r: { key: string; cells: Record<string, { status: string }> }) => r.key === "browser_revenuecat" && r.cells.Demo.status === "BROWSER")).toBe(true);
  });
});

describe("tts_generate.ts --analyze", () => {
  test("flags flat sine tone as monotoneRisk true and varied pitch sweep as false", () => {
    const flatMp3 = path.join(tmpDir, "flat.mp3");
    const variedMp3 = path.join(tmpDir, "varied.mp3");
    const mkFlat = runCmd([
      "ffmpeg", "-y", "-loglevel", "error",
      "-f", "lavfi", "-i", "sine=frequency=180:duration=2.0",
      "-c:a", "libmp3lame", "-b:a", "128k", flatMp3,
    ]);
    expect(mkFlat.exitCode).toBe(0);

    const flatRes = runCmd(["bun", "run", path.join(HERE, "tts_generate.ts"), "--analyze", flatMp3, "--json"]);
    expect(flatRes.exitCode).toBe(0);
    const flat = JSON.parse(flatRes.stdout);
    expect(flat.prosody.voicedFrames).toBeGreaterThan(10);
    expect(flat.prosody.pitchStdSt).toBeLessThan(0.5);
    expect(flat.prosody.monotoneRisk).toBe(true);

    // Alternating low/high vocal-range pitch sweep simulates lively pitch variation
    const mkVaried = runCmd([
      "ffmpeg", "-y", "-loglevel", "error",
      "-f", "lavfi", "-i", "aevalsrc=0.5*sin(2*PI*(190+75*sin(2*PI*1.6*t))*t):s=16000:d=2.4",
      "-c:a", "libmp3lame", "-b:a", "128k", variedMp3,
    ]);
    expect(mkVaried.exitCode).toBe(0);

    const variedRes = runCmd(["bun", "run", path.join(HERE, "tts_generate.ts"), "--analyze", variedMp3, "--json"]);
    expect(variedRes.exitCode).toBe(0);
    const varied = JSON.parse(variedRes.stdout);
    expect(varied.prosody.pitchStdSt).toBeGreaterThanOrEqual(1.5);
    expect(varied.prosody.monotoneRisk).toBe(false);
  });
});

describe("reels_compose.ts & reels_check.ts extended coverage", () => {
  test("warns on hudAvoidY overlap, stamp/subtitle collision, and duration bounds; supports beacons", () => {
    const icon = writeTmp("ext-icon.png", "png");
    const clip = writeTmp("ext-clip.mp4", "mp4");
    const vo = writeTmp("ext-vo.wav", "wav");
    const music = writeTmp("ext-music.wav", "wav");
    const mPath = writeTmp(
      "ext-manifest.json",
      JSON.stringify({
        title: "Beacon",
        icon,
        hudAvoidY: [[300, 420]],
        voiceovers: [{ file: vo, atSec: 0.2 }],
        music: { file: music, gainDb: -14 },
        beacons: [{ atSec: 0.4, dur: 1.5, x: 500, y: 760, color: "#38bdf8", radiusPx: 90, pillar: true }],
        shots: [{ src: clip, dur: 3.0 }],
        overlays: [{ kind: "stamp", text: "GO!", style: "win", atSec: 0.5, dur: 1.2 }],
        subtitles: [{ startSec: 0.6, endSec: 2.0, text: "Tap fast!", y: 360 }],
      }),
    );
    const work = path.join(tmpDir, "hf-ext");
    const res = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), mPath, "--work-dir", work, "--dry-run", "--json"]);
    expect(res.exitCode).toBe(0);
    const report = JSON.parse(res.stdout);
    const warns = report.warnings.join(" | ");
    expect(warns).toContain("hudAvoidY");
    expect(warns).toContain("captionFont is unset");
    expect(warns).toContain("outside the 8-15s Reels target");
    const html = readFileSync(report.html, "utf8");
    expect(html).toContain("beacon");
  });

  test("warns on bare raw gameplay without VO, subtitles, overlays, or touches", () => {
    const icon = writeTmp("bare-icon.png", "png");
    const clip = writeTmp("bare-clip.mp4", "mp4");
    const mPath = writeTmp(
      "bare-manifest.json",
      JSON.stringify({
        title: "Bare",
        icon,
        shots: [{ src: clip, dur: 9.0 }],
      }),
    );
    const work = path.join(tmpDir, "hf-bare");
    const res = runCmd(["bun", "run", path.join(HERE, "reels_compose.ts"), mPath, "--work-dir", work, "--dry-run", "--json"]);
    expect(res.exitCode).toBe(0);
    const report = JSON.parse(res.stdout);
    expect(report.warnings.join(" | ")).toContain("bare raw gameplay");
  });

  test("reels_check.ts honors --min-sec, --max-sec, --no-loudness, and flags frozen spans", () => {
    const frozen = path.join(tmpDir, "frozen.mp4");
    const mk = runCmd([
      "ffmpeg", "-y", "-loglevel", "error",
      "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=0.5",
      "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
      "-vf", "tpad=stop_mode=clone:stop_duration=4.5",
      "-shortest", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-g", "30",
      "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
      "-c:a", "aac", "-movflags", "+faststart", frozen,
    ]);
    expect(mk.exitCode).toBe(0);

    const res = runCmd([
      "bun", "run", path.join(HERE, "reels_check.ts"), frozen,
      "--min-sec", "6", "--max-sec", "10", "--no-loudness", "--json",
    ]);
    expect(res.exitCode).toBe(1);
    const parsed = JSON.parse(res.stdout);
    const msg = [...parsed.errors, ...parsed.warnings].join(" | ");
    expect(msg).toMatch(/duration|outside allowed range/i);
    expect(msg).toMatch(/static|frozen/i);
    expect(msg).not.toMatch(/LUFS|loudness/i);
    expect(typeof parsed.gameplayDupRatio).toBe("number");
    expect(parsed.gameplayDupRatio).toBeGreaterThan(0.25);
  }, 60000);
});

describe("asc_downloads_ingest.ts", () => {
  test("pure helpers settle dates, prioritize ONGOING, dedup instances, and filter First-time downloads", async () => {
    const mod = await import("./asc_downloads_ingest.ts");
    expect(mod.settledBefore(new Date("2026-12-30T12:00:00Z"), 3)).toBe("2026-12-28");
    expect(mod.toReportDate("2026-10-28 00:00:00.000000")).toBe("2026-10-28");

    const tsv = "Date\tDownload Type\tSource Type\tPage Type\tTerritory\tDevice\tCounts\n2026-12-20\tFirst-time download\tApp Store search\tProduct page\tUS\tiPhone\t10\n2026-12-20\tRedownload\tApp Store search\tProduct page\tUS\tiPhone\t99\n2026-12-20\tFirst-time download\tApp Store search\tProduct page\tUS\tiPhone\t5\n";
    const parsed = mod.parseSegment(tsv);
    expect(parsed).toHaveLength(3);

    const dedup = mod.newestRowsPerDate([
      { processingDate: "2026-12-21", rows: [{ Date: "2026-12-20", Counts: "3", "Download Type": "First-time download" }] },
      { processingDate: "2026-12-22", rows: [{ Date: "2026-12-20", Counts: "7", "Download Type": "First-time download" }] },
    ]);
    expect(dedup).toHaveLength(1);
    expect(dedup[0].Counts).toBe("7");

    const merged = mod.mergeRequestRows([
      [{ Date: "2026-12-20", Counts: "10", "Download Type": "First-time download" }],
      [{ Date: "2026-12-20", Counts: "99", "Download Type": "First-time download" }, { Date: "2026-12-19", Counts: "4", "Download Type": "First-time download" }],
    ]);
    expect(merged).toHaveLength(2);
    expect(merged.find((r) => r.Date === "2026-12-20")?.Counts).toBe("10");

    const agg = mod.aggregateRows(mod.DOWNLOAD_REPORTS[0], parsed);
    expect(agg).toHaveLength(1);
    expect(agg[0].downloads).toBe(15);

    const events = mod.toEvents("app_downloads_total_reported", agg);
    expect(events[0].distinct_id).toBe("asc-analytics");
    expect(events[0].properties.$process_person_profile).toBe(false);
    expect(events[0].properties.platform).toBe("ios");
    expect(events[0].properties.downloads).toBe(15);

    const help = runCmd(["bun", "run", path.join(HERE, "asc_downloads_ingest.ts"), "--help"]);
    expect(help.exitCode).toBe(0);
    const bad = runCmd(["bun", "run", path.join(HERE, "asc_downloads_ingest.ts"), "--app-id", "123"]);
    expect(bad.exitCode).toBe(2);
  });
});

describe("aso_pack_check.ts", () => {
  function writeStubPng(rel: string, width: number, height: number, colorType: number, fillByte = 1) {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = colorType; // 2 = RGB, 6 = RGBA
    const chunk = pngChunk("IHDR", ihdr);
    const iend = pngChunk("IEND", new Uint8Array([fillByte]));
    const full = path.join(tmpDir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, Buffer.concat([sig, chunk, iend]));
    return full;
  }

  test("validates exact dimensions, forbids alpha on iOS icon/feature/Play phone, and reports md5 duplicates", () => {
    const dir = path.join(tmpDir, "aso-good");
    writeStubPng("aso-good/ios-icon.png", 1024, 1024, 2, 1);
    writeStubPng("aso-good/play-icon.png", 512, 512, 2, 2);
    writeStubPng("aso-good/feature-graphic.png", 1024, 500, 2, 3);
    writeStubPng("aso-good/iphone-6.9-1.png", 1320, 2868, 2, 4);
    writeStubPng("aso-good/play-phone-1.png", 1080, 1920, 2, 5);
    const ok = runCmd(["bun", "run", path.join(HERE, "aso_pack_check.ts"), "--dir", dir, "--json"]);
    expect(ok.exitCode).toBe(0);
    const okParsed = JSON.parse(ok.stdout);
    expect(okParsed.errors).toHaveLength(0);
    expect(okParsed.assets).toHaveLength(5);
    expect(okParsed.assets[0].md5).toMatch(/^md5:[a-f0-9]{32}$/);

    const badDir = path.join(tmpDir, "aso-bad");
    writeStubPng("aso-bad/ios-icon.png", 1024, 1024, 6, 9); // RGBA alpha forbidden
    writeStubPng("aso-bad/feature-graphic.png", 1024, 500, 6, 8); // RGBA alpha forbidden
    writeStubPng("aso-bad/play-phone-1.png", 1000, 1920, 2, 7); // wrong width
    writeStubPng("aso-bad/play-phone-2.png", 1000, 1920, 2, 7); // duplicate md5
    const bad = runCmd(["bun", "run", path.join(HERE, "aso_pack_check.ts"), "--dir", badDir, "--json"]);
    expect(bad.exitCode).toBe(1);
    const badParsed = JSON.parse(bad.stdout);
    expect(badParsed.errors.join(" ")).toContain("alpha channel");
    expect(badParsed.errors.join(" ")).toContain("expected 1080x1920");
    expect(badParsed.duplicates).toHaveLength(1);
  });
});

describe("reconcile_snapshot.ts --live", () => {
  test("fetches mocked Meta, PostHog, and RevenueCat data and honors --offline", async () => {
    const mod = await import("./reconcile_snapshot.ts");
    const cfg = {
      games: [
        {
          name: "LiveGame",
          cohortAgeDays: 14,
          metaAdAccountId: "12345",
          posthogProjectId: "99",
          revenueCatProjectId: "rc1",
          overrides: { adMobReport: { totalRevenue: 20 } },
        },
      ],
    };

    const offline = await mod.fetchLiveBundle(cfg, { offline: true });
    expect(offline.warnings).toHaveLength(0);
    expect(offline.games[0].meta?.spend).toBeUndefined();

    let phCalls = 0;
    const live = await mod.fetchLiveBundle(cfg, {
      days: 14,
      env: { META_ACCESS_TOKEN: "m_tok", POSTHOG_PERSONAL_API_KEY: "p_tok", POSTHOG_HOST: "https://eu.posthog.com", REVENUECAT_API_KEY: "r_tok" },
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.includes("graph.facebook.com")) {
          return Response.json({
            data: [{
              spend: "120",
              impressions: "10000",
              clicks: "200",
              actions: [{ action_type: "video_view", value: "3500" }, { action_type: "mobile_app_install", value: "80" }],
              video_thruplay_watched_actions: [{ action_type: "video_view", value: "900" }],
            }],
          });
        }
        if (url.includes("eu.posthog.com")) {
          phCalls++;
          if (phCalls === 1) return Response.json({ results: [[18]] }); // ILRD (10% drift vs 20)
          if (phCalls === 2) return Response.json({ results: [[150]] }); // ASC downloads
          return Response.json({ results: [[0.42, 0.16]] }); // D1, D7
        }
        if (url.includes("api.revenuecat.com")) {
          return Response.json({ metrics: [{ id: "revenue", value: 180 }] });
        }
        return new Response("nf", { status: 404 });
      },
    });
    const reconciled = mod.reconcileGames(live.games, live.warnings);
    expect(reconciled.games[0].spend).toBe(120);
    expect(reconciled.games[0].installs).toBe(80);
    expect(reconciled.games[0].adRevenue).toBe(18);
    expect(reconciled.games[0].grossIapRevenue).toBe(180);
    expect(reconciled.games[0].d1Retention).toBe(0.42);
    expect(reconciled.games[0].d7Retention).toBe(0.16);
    expect(reconciled.games[0].totalInstalls).toBe(150);
  });
});
