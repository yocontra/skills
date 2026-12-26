#!/usr/bin/env python3
"""Behavior tests for the game plugin's scripts, run by the plugin-script-tests hook."""

import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent

MAKE_FRAMES = """
import sys
from pathlib import Path
from PIL import Image, ImageDraw
out, kind = Path(sys.argv[1]), sys.argv[2]
for i in range(12):
    image = Image.new("RGB", (256, 192), (60, 80, 100))
    draw = ImageDraw.Draw(image)
    draw.rectangle((10 + 3 * i, 20, 60 + 3 * i, 60), fill=(200, 180, 90))
    if kind == "flicker" and i % 2:
        draw.rectangle((130, 70, 150, 90), fill=(230, 230, 230))
    if kind == "slow" and i % 4 < 2:
        draw.rectangle((130, 70, 150, 90), fill=(230, 230, 230))
    if kind == "ramp":
        image.paste((60 + 9 * i,) * 3, (0, 0, 256, 192))
    if kind == "pop" and i >= 4:
        draw.rectangle((192, 128, 255, 191), fill=(150, 150, 150))
    image.save(out / f"{i}.png")
"""


def run(*command):
    return subprocess.run(
        [str(c) for c in command], capture_output=True, text=True, timeout=300
    )


class Temp(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.dir = Path(temp.name)

    def write(self, name, text):
        path = self.dir / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        return path


class FrameTimes(Temp):
    def judge(self, text, *flags):
        path = self.write("capture", text)
        result = run("node", HERE / "frame_times.mjs", path, "--json", *flags)
        return result, json.loads(result.stdout) if result.stdout else None

    def test_steady_vsync_passes(self):
        result, report = self.judge(json.dumps([16.6, 16.8] * 200))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(report["pass"])

    def test_good_average_with_a_hitch_fails(self):
        result, report = self.judge(json.dumps([8.3] * 600 + [120] + [8.3] * 600))
        self.assertEqual(result.returncode, 1)
        self.assertGreater(report["averageFps"], 100)
        self.assertEqual(report["hitches"][0]["ms"], 120)

    def test_steady_but_slow_fails_without_hitches(self):
        _, report = self.judge(json.dumps([22.0] * 300))
        self.assertFalse(report["pass"])
        self.assertEqual(report["hitches"], [])

    def test_presentmon_columns_and_na(self):
        rows = ["Application,MsBetweenPresents,MsCPUBusy,MsGPUTime"]
        rows += ["game.exe,16.6,5,14"] * 100 + ["game.exe,NA,NA,NA"]
        _, report = self.judge("\n".join(rows))
        self.assertEqual(report["frames"], 100)
        self.assertEqual(report["boundBy"], "gpu")

    def test_unreal_trailing_header_is_ignored(self):
        header = "EVENTS,FrameTime,GameThreadTime,RenderThreadTime,GPUTime"
        rows = [header] + [",16.6,15,6,9"] * 60 + [header, "[HasHeaderRowAtEnd],1"]
        _, report = self.judge("\n".join(rows))
        self.assertEqual((report["frames"], report["boundBy"]), (60, "cpu"))

    def test_rare_dropped_frames_fail(self):
        _, report = self.judge(json.dumps(([16.6] * 100 + [31]) * 5))
        self.assertEqual(len(report["hitches"]), 5)

    def test_flag_with_equals_and_unknown_flag(self):
        _, report = self.judge(json.dumps([16.6] * 100), "--fps=120")
        self.assertEqual((report["targetFps"], report["pass"]), (120, False))
        result, _ = self.judge(json.dumps([16.6] * 100), "--fsp", "120")
        self.assertEqual(result.returncode, 2)

    def test_several_processes_need_a_choice(self):
        rows = ["Application,MsBetweenPresents"]
        rows += ["game.exe,16.6", "other.exe,50"] * 100
        result, _ = self.judge("\n".join(rows))
        self.assertEqual(result.returncode, 2)
        self.assertIn("other.exe", result.stderr)
        _, report = self.judge("\n".join(rows), "--process", "game.exe")
        self.assertTrue(report["pass"])

    def test_unknown_json_column_names_the_keys(self):
        result, _ = self.judge(json.dumps([{"ms": 16}] * 9), "--column", "x")
        self.assertEqual(result.returncode, 2)
        self.assertIn("columns are: ms", result.stderr)

    def test_unknown_column_names_the_columns(self):
        result, _ = self.judge("a,b\n1,2")
        self.assertEqual(result.returncode, 2)
        self.assertIn("a, b", result.stderr)


class NativeResolutionLint(Temp):
    def lint(self):
        result = run("node", HERE / "native_res_lint.mjs", self.dir, "--json")
        self.assertIn(result.returncode, (0, 1), result.stderr)
        return json.loads(result.stdout)

    def assert_findings(self, count):
        findings = self.lint()["findings"]
        self.assertEqual(len(findings), count, findings)

    def test_violations_in_each_engine(self):
        for name, text in {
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
        }.items():
            with self.subTest(name):
                path = self.write(name, text)
                self.assert_findings(1)
                path.unlink()

    def test_native_settings_pass(self):
        self.write("a.js", "renderer.setPixelRatio(window.devicePixelRatio)")
        self.write("b.js", "const r = new THREE.WebGLRenderer()")
        self.write("c.js", "engine.setHardwareScalingLevel(1 / devicePixelRatio)")
        self.write("d.js", "const s = Math.min(w, h) * devicePixelRatio")
        self.write(
            "e.js", "const dpr = devicePixelRatio;\nconst s = Math.min(a, b) / dpr"
        )
        self.write("Source/A.cpp", "S->SetResolutionScaleNormalized(1.0f);")
        self.write("Config/DefaultEngine.ini", "r.ScreenPercentage=100")
        self.write("Assets/URP.asset", "  m_RenderScale: 1")
        self.write("Assets/A.cs", "asset.renderScale = 1.0f;")
        self.assert_findings(0)

    def test_missing_pixel_ratio_is_found(self):
        self.write("a.js", "// setPixelRatio(x)\nr = new THREE.WebGLRenderer()")
        self.assert_findings(1)

    def test_fiber_default_is_found(self):
        self.write(
            "a.tsx",
            "import { Canvas } from '@react-three/fiber'\n<Canvas onCreated={() => {}}>",
        )
        self.write(
            "b.tsx",
            "import { Canvas } from '@react-three/fiber'\n<Canvas dpr={devicePixelRatio}>",
        )
        self.assertEqual([f["file"] for f in self.lint()["findings"]], ["a.tsx"])

    def test_comments_and_dependencies_are_skipped(self):
        self.write("a.js", "// setPixelRatio(1)")
        self.write("node_modules/x/a.js", "renderer.setPixelRatio(1)")
        self.assert_findings(0)

    def test_git_ignored_output_is_skipped(self):
        run("git", "init", "-q", self.dir)
        self.write(".gitignore", "out/")
        self.write("out/a.js", "renderer.setPixelRatio(1)")
        self.write("src/a.js", "renderer.setPixelRatio(1)")
        findings = self.lint()["findings"]
        self.assertEqual([f["file"] for f in findings], ["src/a.js"])

    def test_only_pixel_art_allows_a_line(self):
        self.write("a.js", "r.setPixelRatio(1) // native-res-ok: faster")
        self.assert_findings(1)
        self.write("a.js", "r.setPixelRatio(1) // native-res-ok: pixel art")
        report = self.lint()
        self.assertEqual((len(report["findings"]), len(report["allowed"])), (0, 1))


@unittest.skipUnless(shutil.which("uv"), "uv runs the flicker script")
class Flicker(Temp):
    def scan(self, kind):
        frames = self.dir / kind
        frames.mkdir()
        made = run("uv", "run", "--no-project", "--with", "pillow", "python", "-c",
                   MAKE_FRAMES, frames, kind)  # fmt: skip
        self.assertEqual(made.returncode, 0, made.stderr)
        out = self.dir / f"{kind}-out"
        return run("uv", "run", HERE / "flicker.py", frames, "--out", out), out

    def test_smooth_motion_is_clean(self):
        result, _ = self.scan("smooth")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_flicker_is_located(self):
        result, out = self.scan("flicker")
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn("at x=128 y=64", result.stdout)
        self.assertTrue((out / "flicker-1.png").is_file())

    def test_slow_flicker_and_shell_order(self):
        result, _ = self.scan("slow")
        self.assertIn("at x=128 y=64", result.stdout)
        self.scan("ramp")
        frames = sorted(map(str, (self.dir / "ramp").iterdir()))
        result = run("uv", "run", HERE / "flicker.py", *frames)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_pop_names_the_frame_pair(self):
        result, _ = self.scan("pop")
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn("at x=192 y=128, 3.png -> 4.png", result.stdout)

    def test_too_few_frames(self):
        result = run("uv", "run", HERE / "flicker.py", self.dir)
        self.assertEqual(result.returncode, 2)


if __name__ == "__main__":
    unittest.main()
