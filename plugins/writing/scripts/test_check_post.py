#!/usr/bin/env python3
"""Unit tests for plugins/writing/scripts/check_post.py."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "check_post.py"


def run_check(
    *args: str,
    stdin: str = "",
    env_override: dict[str, str | None] | None = None,
) -> subprocess.CompletedProcess[str]:
    env = dict(os.environ)
    if env_override:
        for k, v in env_override.items():
            if v is None:
                env.pop(k, None)
            else:
                env[k] = v
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        input=stdin,
        text=True,
        capture_output=True,
        env=env,
    )


class CheckPostTests(unittest.TestCase):
    def test_clean_hn_submission_passes(self) -> None:
        body = (
            "I built a small profiling tool for SQLite queries. "
            "It parses EXPLAIN QUERY PLAN output, checks table statistics, and prints candidate indexes "
            "without opening a network connection or requiring an account. "
            "Short queries finish fast. "
            "On a 4 GB database with messy join orders, index estimation still misses some composite keys, "
            "so verify every suggestion against your real workload before deploying. "
            "I wrote this by hand after hitting slow CI regressions twice this month."
        )
        res = run_check(
            "--platform",
            "hn",
            "--title",
            "Show HN: sqprof – local SQLite query profiler (Rust)",
            "--url",
            "https://example.org/sqprof-writeup",
            stdin=body,
        )
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        self.assertIn("OK", res.stdout)

    def test_hn_title_violations(self) -> None:
        long_title = (
            "10 Ways Our Revolutionary Tool Makes SQLite Faster Today! | AcmeBlog"
        )
        # Pad over 80 characters cleanly.
        long_title = long_title.replace("Makes", "Dramatically Makes Every Single")
        self.assertGreater(len(long_title), 80)
        res = run_check("--platform", "hn", "--title", long_title, "--json")
        self.assertEqual(res.returncode, 2)
        data = json.loads(res.stdout)
        codes = {f["code"] for f in data["findings"]}
        self.assertIn("title_too_long", codes)
        self.assertIn("title_exclamation", codes)
        self.assertIn("title_hype", codes)
        self.assertIn("title_listicle", codes)
        self.assertIn("title_site_suffix", codes)

    def test_url_violations_hn_and_lobsters(self) -> None:
        r1 = run_check(
            "--platform",
            "hn",
            "--url",
            "https://news.ycombinator.com/item?id=12345",
            "--json",
        )
        self.assertEqual(r1.returncode, 2)
        self.assertIn(
            "hn_direct_item_url",
            {f["code"] for f in json.loads(r1.stdout)["findings"]},
        )

        r2 = run_check(
            "--platform",
            "hn",
            "--url",
            "https://bit.ly/abc123",
            "--json",
        )
        self.assertEqual(r2.returncode, 2)
        self.assertIn(
            "url_shortener",
            {f["code"] for f in json.loads(r2.stdout)["findings"]},
        )

        r3 = run_check(
            "--platform",
            "hn",
            "--url",
            "https://medium.com/@user/post?utm_source=x",
            "--json",
        )
        self.assertEqual(r3.returncode, 1)
        codes3 = {f["code"] for f in json.loads(r3.stdout)["findings"]}
        self.assertIn("hn_weak_domain", codes3)
        self.assertIn("tracking_params", codes3)

        r4 = run_check(
            "--platform",
            "lobsters",
            "--url",
            "https://github.com/org/repo",
            "--json",
        )
        self.assertEqual(r4.returncode, 2)
        self.assertIn(
            "lobsters_forge_url",
            {f["code"] for f in json.loads(r4.stdout)["findings"]},
        )

        r5 = run_check(
            "--platform",
            "lobsters",
            "--url",
            "https://example.org/post?ref=lobsters",
            "--json",
        )
        self.assertEqual(r5.returncode, 2)
        self.assertIn(
            "lobsters_attribution_param",
            {f["code"] for f in json.loads(r5.stdout)["findings"]},
        )

    def test_lobsters_title_violations(self) -> None:
        r_emoji = run_check(
            "--platform",
            "lobsters",
            "--title",
            "Fast SQLite index tool 🚀",
            "--json",
        )
        self.assertEqual(r_emoji.returncode, 2)
        self.assertIn(
            "lobsters_title_emoji",
            {f["code"] for f in json.loads(r_emoji.stdout)["findings"]},
        )

        r_caps = run_check(
            "--platform",
            "lobsters",
            "--title",
            "FAST SQLITE INDEX TOOL",
            "--json",
        )
        self.assertEqual(r_caps.returncode, 2)
        self.assertIn(
            "lobsters_title_allcaps",
            {f["code"] for f in json.loads(r_caps.stdout)["findings"]},
        )

        r_ask = run_check(
            "--platform",
            "lobsters",
            "--title",
            "Ask Lobsters: how do you profile SQLite?",
            "--json",
        )
        self.assertEqual(r_ask.returncode, 2)
        self.assertIn(
            "lobsters_ask_prefix",
            {f["code"] for f in json.loads(r_ask.stdout)["findings"]},
        )

    def test_ai_smell_checks_and_burstiness(self) -> None:
        slop = (
            "In today's fast-paced world, we delve into a pivotal tool. "
            "It's not just fast, it's a game-changer — truly — really — yes. "
            "Moreover, it scales well. Furthermore, it runs locally. Additionally, it stays simple.\n\n"
            "- **Speed**: runs fast.\n"
            "- **Safety**: avoids crashes.\n"
            "- **Clarity**: prints plans.\n"
            "- **Portability**: ships anywhere.\n"
        )
        res = run_check("--platform", "blog", "--json", stdin=slop)
        self.assertEqual(res.returncode, 1)
        codes = {f["code"] for f in json.loads(res.stdout)["findings"]}
        self.assertIn("ai_cliche", codes)
        self.assertIn("negative_parallelism", codes)
        self.assertIn("em_dash_density", codes)
        self.assertIn("bold_bullet_wall", codes)
        self.assertIn("transition_stacking", codes)

        uniform = " ".join(
            [
                "Our parser reads every query file.",
                "Our planner checks every table row.",
                "Our runner writes every index hint.",
                "Our server logs every cache hit.",
                "Our client sends every batch job.",
                "Our worker drops every stale key.",
            ]
        )
        res_u = run_check("--platform", "blog", "--json", stdin=uniform)
        self.assertEqual(res_u.returncode, 1)
        self.assertIn(
            "low_burstiness",
            {f["code"] for f in json.loads(res_u.stdout)["findings"]},
        )

    def test_code_blocks_are_ignored(self) -> None:
        text = (
            "I wrote a parser for our test runner.\n\n"
            "```text\n"
            "delve pivotal evolving landscape — — — —\n"
            "it's not just X, it's Y\n"
            "```\n\n"
            "It handles empty files and prints clear errors.\n"
        )
        with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False) as tf:
            tf.write(text)
            path = tf.name
        try:
            res = run_check("--platform", "blog", "--file", path, "--json")
            self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
            self.assertEqual(json.loads(res.stdout)["findings"], [])
        finally:
            os.unlink(path)

    def test_detector_missing_key_exits_2(self) -> None:
        res = run_check(
            "--platform",
            "blog",
            "--detector",
            "pangram",
            stdin="Plain human technical writing.",
            env_override={"PANGRAM_API_KEY": None},
        )
        self.assertEqual(res.returncode, 2)
        self.assertIn("PANGRAM_API_KEY", res.stderr)


if __name__ == "__main__":
    unittest.main()
