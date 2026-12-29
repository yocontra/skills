#!/usr/bin/env python3
"""Tests for scripts/flatten-skills.py. Run: python3 scripts/test_flatten_skills.py"""

from __future__ import annotations

import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import unittest

REPO = pathlib.Path(__file__).resolve().parent.parent
FLATTEN = REPO / "scripts" / "flatten-skills.py"
LINT_SKILL = (
    REPO
    / "plugins"
    / "skill-improver"
    / "skills"
    / "skill-improver"
    / "scripts"
    / "lint-skill.mjs"
)

KNOWN_CLAUDE_REFS = {
    "/go-time",
    "/openspec:apply",
    "/openspec:archive",
    "/openspec:explore",
    "/openspec:propose",
    "/openspec:setup",
    "/openspec:sync",
    "/openspec:update",
}


def clean_env(home: pathlib.Path) -> dict[str, str]:
    env = {
        k: v
        for k, v in os.environ.items()
        if k
        not in (
            "CODEX_HOME",
            "CLAUDE_CONFIG_DIR",
            "XDG_CONFIG_HOME",
            "XDG_DATA_HOME",
            "PI_CODING_AGENT_DIR",
        )
    }
    env["HOME"] = str(home)
    return env


class FlattenSkillsTest(unittest.TestCase):
    def test_flatten_and_link_across_harnesses(self):
        expected_plugin_skills = list((REPO / "plugins").glob("*/skills/*/SKILL.md"))
        expected_count = len(expected_plugin_skills) + 1  # + openspec-setup
        for sk in expected_plugin_skills:
            KNOWN_CLAUDE_REFS.add(f"/{sk.parent.parent.parent.name}:{sk.parent.name}")

        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            home = root / "home"
            out = root / "out"
            home.mkdir()
            env = clean_env(home)

            subprocess.run(
                [
                    sys.executable,
                    str(FLATTEN),
                    "--out",
                    str(out),
                    "--link",
                    "agents,omp,antigravity,agy,codex,opencode,pi,cursor,gemini,claude",
                ],
                check=True,
                env=env,
                capture_output=True,
                text=True,
            )

            skills_out = out / "skills"
            plugins_out = out / "plugins"
            manifest = json.loads((out / "manifest.json").read_text())

            self.assertEqual(len(manifest["skills"]), expected_count)
            self.assertIn("openspec-setup", manifest["skills"])

            skill_dirs = sorted(p for p in skills_out.iterdir() if p.is_dir())
            self.assertEqual(len(skill_dirs), expected_count)

            # Every flattened SKILL.md is valid, stripped of Claude-only keys and leftover vars.
            for sdir in skill_dirs:
                sk = sdir / "SKILL.md"
                self.assertTrue(sk.is_file(), f"missing SKILL.md in {sdir}")
                text = sk.read_text()
                self.assertTrue(
                    text.startswith("---\n"), f"missing frontmatter in {sk}"
                )
                end = text.find("\n---", 3)
                self.assertGreater(end, 0, f"unclosed frontmatter in {sk}")
                fm = text[:end]
                body = text[end + 4 :]
                self.assertIn(f"name: {sdir.name}", fm)
                self.assertNotIn("\nallowed-tools:", fm)
                self.assertNotRegex(body, r"(?m)^\$ARGUMENTS\s*$")
                self.assertNotIn("${CLAUDE_PLUGIN_ROOT}", text)
                for ref in KNOWN_CLAUDE_REFS:
                    self.assertNotRegex(
                        text,
                        rf"(?<![\w.:/-]){re.escape(ref)}(?![\w/-])",
                        f"unrewritten {ref} in {sk}",
                    )

            setup_fm = (
                (skills_out / "openspec-setup" / "SKILL.md")
                .read_text()
                .split("\n---", 1)[0]
            )
            self.assertNotIn("\ncategory:", setup_fm)
            self.assertNotIn("\ntags:", setup_fm)

            # Shared plugin markdown files must also have /plugin:skill references rewritten.
            for shared_md in plugins_out.glob("*/shared/*.md"):
                txt = shared_md.read_text()
                self.assertNotIn("${CLAUDE_PLUGIN_ROOT}", txt)
                for ref in KNOWN_CLAUDE_REFS:
                    self.assertNotRegex(
                        txt,
                        rf"(?<![\w.:/-]){re.escape(ref)}(?![\w/-])",
                        f"unrewritten {ref} in {shared_md}",
                    )

            # Tailored Harness compatibility notes appear only when matching primitives exist.
            go_time_txt = (skills_out / "workflow-go-time" / "SKILL.md").read_text()
            self.assertIn("## Harness compatibility", go_time_txt)
            self.assertIn("`Workflow(...)`", go_time_txt)
            self.assertIn("`Agent(...)`", go_time_txt)

            humanizer_txt = (skills_out / "humanizer" / "SKILL.md").read_text()
            self.assertNotIn("## Harness compatibility", humanizer_txt)

            # Link targets are created and aliased paths are deduplicated.
            self.assertIn("agents", manifest["links"])
            self.assertNotIn("omp", manifest["links"])
            self.assertIn("antigravity", manifest["links"])
            self.assertNotIn("agy", manifest["links"])
            for target_dir in (
                home / ".agents" / "skills",
                home / ".gemini" / "config" / "skills",
                home / ".codex" / "skills",
                home / ".config" / "opencode" / "skills",
                home / ".pi" / "agent" / "skills",
                home / ".cursor" / "skills",
                home / ".gemini" / "skills",
                home / ".claude" / "skills",
            ):
                self.assertEqual(
                    len(list(target_dir.iterdir())),
                    expected_count,
                    f"bad count in {target_dir}",
                )
                sample = target_dir / "openspec-setup"
                self.assertTrue(sample.is_symlink())
                self.assertEqual(
                    sample.resolve(), (skills_out / "openspec-setup").resolve()
                )

            # Run lint-skill.mjs across all flattened skills (verifies frontmatter, length, links).
            lint = subprocess.run(
                ["node", str(LINT_SKILL), str(skills_out)],
                capture_output=True,
                text=True,
            )
            # OpenSpec's references are unmodified upstream copies: their wording is
            # not ours to fix, and they name files in code spans, not links. Every
            # other finding in that skill still counts.
            errors = [
                line
                for line in lint.stdout.splitlines()
                if line.startswith("ERROR")
                and not re.search(
                    r"/openspec/SKILL\.md: (ANTIPATTERN|UNREACHABLE) references/", line
                )
            ]
            self.assertIn(lint.returncode, (0, 1), lint.stderr)
            self.assertIn("skill(s)", lint.stdout, lint.stderr)
            self.assertEqual(errors, [], "lint-skill.mjs failed")

    def test_plugins_subset_and_uninstall(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            home = root / "home"
            out = root / "out"
            home.mkdir()
            env = clean_env(home)

            subprocess.run(
                [
                    sys.executable,
                    str(FLATTEN),
                    "--out",
                    str(out),
                    "--plugins",
                    "gh,humanizer",
                    "--link",
                    "codex,antigravity",
                ],
                check=True,
                env=env,
                capture_output=True,
                text=True,
            )

            expected = sorted(
                f"gh-{p.parent.name}"
                if not p.parent.name.startswith("gh")
                else p.parent.name
                for p in (REPO / "plugins" / "gh" / "skills").glob("*/SKILL.md")
            ) + ["humanizer"]
            installed = sorted(p.name for p in (out / "skills").iterdir() if p.is_dir())
            self.assertEqual(installed, sorted(expected))

            codex_dir = home / ".codex" / "skills"
            agy_dir = home / ".gemini" / "config" / "skills"
            self.assertEqual(
                sorted(p.name for p in codex_dir.iterdir()), sorted(expected)
            )
            self.assertEqual(
                sorted(p.name for p in agy_dir.iterdir()), sorted(expected)
            )

            # Unrelated user skills must survive uninstall.
            custom = codex_dir / "custom-skill"
            custom.mkdir()
            (custom / "SKILL.md").write_text(
                "---\nname: custom-skill\ndescription: mine\n---\n"
            )

            subprocess.run(
                [sys.executable, str(FLATTEN), "--out", str(out), "--uninstall"],
                check=True,
                env=env,
                capture_output=True,
                text=True,
            )

            self.assertFalse((out / "skills").exists())
            self.assertFalse((out / "plugins").exists())
            self.assertFalse((out / "manifest.json").exists())
            self.assertEqual([p.name for p in codex_dir.iterdir()], ["custom-skill"])
            self.assertEqual(list(agy_dir.iterdir()), [])

    def test_project_mode_and_uninstall(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            home = root / "home"
            proj = root / "repo"
            home.mkdir()
            (proj / ".claude").mkdir(parents=True)
            (proj / ".claude" / "settings.json").write_text(
                json.dumps(
                    {"enabledPlugins": {"security@skills": True, "other@third": True}}
                )
            )
            env = clean_env(home)

            # Committed sibling skill under .agents/skills must survive sync and uninstall.
            skills_dir = proj / ".agents" / "skills"
            skills_dir.mkdir(parents=True)
            sibling = skills_dir / "repo-local"
            sibling.mkdir()
            (sibling / "SKILL.md").write_text("---\nname: repo-local\n---\n")

            subprocess.run(
                [sys.executable, str(FLATTEN), "--project", str(proj)],
                check=True,
                env=env,
                capture_output=True,
                text=True,
            )

            sec_link = skills_dir / "security"
            self.assertTrue(sec_link.is_symlink())
            self.assertEqual(os.readlink(sec_link), "../.skills-cache/skills/security")
            self.assertTrue((sec_link / "SKILL.md").is_file())
            self.assertTrue(sibling.is_dir())

            # Updating enabledPlugins removes retired links and installs new ones.
            (proj / ".claude" / "settings.json").write_text(
                json.dumps({"enabledPlugins": {"api-design@skills": True}})
            )
            subprocess.run(
                [sys.executable, str(FLATTEN), "--project", str(proj)],
                check=True,
                env=env,
                capture_output=True,
                text=True,
            )
            self.assertFalse(sec_link.exists() or sec_link.is_symlink())
            self.assertTrue((skills_dir / "api-design" / "SKILL.md").is_file())
            self.assertTrue(sibling.is_dir())

            # Uninstall removes managed links and cache while keeping sibling skill.
            subprocess.run(
                [sys.executable, str(FLATTEN), "--project", str(proj), "--uninstall"],
                check=True,
                env=env,
                capture_output=True,
                text=True,
            )
            self.assertFalse(
                (skills_dir / "api-design").exists()
                or (skills_dir / "api-design").is_symlink()
            )
            self.assertFalse((proj / ".agents" / ".skills-cache").exists())
            self.assertTrue(sibling.is_dir())

            # Symlinked .agents/skills -> ../.claude/skills must fail safely.
            bad_proj = root / "bad-repo"
            (bad_proj / ".claude" / "skills").mkdir(parents=True)
            (bad_proj / ".claude" / "settings.json").write_text(
                json.dumps({"enabledPlugins": {"security@skills": True}})
            )
            (bad_proj / ".agents").mkdir()
            (bad_proj / ".agents" / "skills").symlink_to("../.claude/skills")
            bad = subprocess.run(
                [sys.executable, str(FLATTEN), "--project", str(bad_proj)],
                env=env,
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(bad.returncode, 0)
            self.assertIn("must" if "must" in bad.stderr else "symlink", bad.stderr)


if __name__ == "__main__":
    unittest.main()
