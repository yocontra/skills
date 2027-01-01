#!/usr/bin/env python3
"""Offline unit tests for plugins/writing/scripts/check_post.py."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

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


class MockDetectorServer:
    def __init__(self, pangram_result: dict[str, Any], gptzero_prob: float) -> None:
        self.pangram_result = pangram_result
        self.gptzero_prob = gptzero_prob
        self.received_texts: list[str] = []
        self.poll_count = 0
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, format: str, *args: Any) -> None:
                return

            def _send(self, code: int, body: dict[str, Any]) -> None:
                raw = json.dumps(body).encode("utf-8")
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)

            def do_POST(self) -> None:
                length = int(self.headers.get("Content-Length", "0"))
                payload = json.loads(self.rfile.read(length).decode("utf-8"))
                if self.path == "/task":
                    outer.received_texts.append(payload.get("text", ""))
                    self._send(200, {"task_id": "t1", "stage": "STAGE_PENDING"})
                elif self.path == "/v2/predict/text":
                    outer.received_texts.append(payload.get("document", ""))
                    self._send(
                        200,
                        {
                            "documents": [
                                {
                                    "completely_generated_prob": outer.gptzero_prob,
                                    "predicted_class": (
                                        "ai" if outer.gptzero_prob >= 0.5 else "human"
                                    ),
                                }
                            ]
                        },
                    )
                else:
                    self._send(404, {"error": "not found"})

            def do_GET(self) -> None:
                if self.path == "/task/t1":
                    outer.poll_count += 1
                    if outer.poll_count == 1:
                        self._send(200, {"task_id": "t1", "stage": "STAGE_PENDING"})
                    else:
                        self._send(200, outer.pangram_result)
                else:
                    self._send(404, {"error": "not found"})

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.port = self.server.server_address[1]
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)

    def __enter__(self) -> MockDetectorServer:
        self.thread.start()
        return self

    def __exit__(self, *args: Any) -> None:
        self.server.shutdown()
        self.server.server_close()


class CheckPostTests(unittest.TestCase):
    def test_clean_hn_metadata_passes(self) -> None:
        res = run_check(
            "--platform",
            "hn",
            "--detector",
            "none",
            "--title",
            "Show HN: sqprof – local SQLite query profiler (Rust)",
            "--url",
            "https://example.org/sqprof-writeup",
        )
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        self.assertIn("OK", res.stdout)

    def test_hn_title_violations(self) -> None:
        long_title = "10 Ways Our Revolutionary Tool Dramatically Makes Every Single SQLite Faster! | AcmeBlog"
        self.assertGreater(len(long_title), 80)
        res = run_check(
            "--platform",
            "hn",
            "--detector",
            "none",
            "--title",
            long_title,
            "--json",
        )
        self.assertEqual(res.returncode, 2)
        codes = {f["code"] for f in json.loads(res.stdout)["findings"]}
        self.assertTrue(
            {
                "title_too_long",
                "title_exclamation",
                "title_hype",
                "title_listicle",
                "title_site_suffix",
            }.issubset(codes)
        )

    def test_url_and_lobsters_rules(self) -> None:
        cases = [
            (
                "hn",
                "https://news.ycombinator.com/item?id=12345",
                2,
                "hn_direct_item_url",
            ),
            ("hn", "https://bit.ly/abc123", 2, "url_shortener"),
            ("hn", "https://medium.com/@user/post?utm_source=x", 1, "hn_weak_domain"),
            ("lobsters", "https://github.com/org/repo", 2, "lobsters_forge_url"),
            (
                "lobsters",
                "https://example.org/post?ref=lobsters",
                2,
                "lobsters_attribution_param",
            ),
        ]
        for platform, url, code, expected in cases:
            res = run_check(
                "--platform",
                platform,
                "--detector",
                "none",
                "--url",
                url,
                "--json",
            )
            self.assertEqual(res.returncode, code, f"{platform} {url}: {res.stdout}")
            self.assertIn(
                expected, {f["code"] for f in json.loads(res.stdout)["findings"]}
            )

        for title, expected in [
            ("Fast SQLite index tool 🚀", "lobsters_title_emoji"),
            ("FAST SQLITE INDEX TOOL", "lobsters_title_allcaps"),
            ("Ask Lobsters: how do you profile SQLite?", "lobsters_ask_prefix"),
        ]:
            res = run_check(
                "--platform",
                "lobsters",
                "--detector",
                "none",
                "--title",
                title,
                "--json",
            )
            self.assertEqual(res.returncode, 2)
            self.assertIn(
                expected, {f["code"] for f in json.loads(res.stdout)["findings"]}
            )

    def test_pangram_v3_async_human_and_flagged(self) -> None:
        human_payload = {
            "stage": "STAGE_SUCCESS",
            "prediction_short": "Human",
            "fraction_human": 0.99,
            "fraction_ai_assisted": 0.01,
            "fraction_ai": 0.0,
            "windows": [],
        }
        with MockDetectorServer(human_payload, 0.05) as srv:
            res = run_check(
                "--platform",
                "blog",
                "--detector",
                "auto",
                "--json",
                stdin="Plain human prose.\n\n```py\nprint('ignored')\n```\n",
                env_override={
                    "PANGRAM_API_KEY": "test-key",
                    "PANGRAM_API_URL": f"http://127.0.0.1:{srv.port}",
                },
            )
            self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
            data = json.loads(res.stdout)
            self.assertEqual(data["detector"]["provider"], "pangram")
            self.assertFalse(data["detector"]["flagged"])
            self.assertEqual(srv.poll_count, 2)
            self.assertNotIn("print('ignored')", srv.received_texts[0])

        ai_payload = {
            "stage": "STAGE_SUCCESS",
            "prediction_short": "AI",
            "fraction_human": 0.05,
            "fraction_ai_assisted": 0.10,
            "fraction_ai": 0.85,
            "windows": [
                {
                    "start_index": 0,
                    "end_index": 80,
                    "label": "AI Generated",
                    "confidence": "High",
                    "ai_assistance_score": 0.95,
                }
            ],
        }
        with MockDetectorServer(ai_payload, 0.92) as srv:
            res = run_check(
                "--platform",
                "blog",
                "--detector",
                "pangram",
                "--json",
                stdin="Synthetic paragraph.",
                env_override={
                    "PANGRAM_API_KEY": "test-key",
                    "PANGRAM_API_URL": f"http://127.0.0.1:{srv.port}",
                },
            )
            self.assertEqual(res.returncode, 1, res.stdout + res.stderr)
            data = json.loads(res.stdout)
            self.assertTrue(data["detector"]["flagged"])
            self.assertEqual(len(data["detector"]["windows"]), 1)

    def test_gptzero_mock_and_missing_keys(self) -> None:
        with MockDetectorServer({}, 0.88) as srv:
            res = run_check(
                "--platform",
                "blog",
                "--detector",
                "auto",
                "--json",
                stdin="Text to check.",
                env_override={
                    "PANGRAM_API_KEY": None,
                    "GPTZERO_API_KEY": "test-key",
                    "GPTZERO_API_URL": f"http://127.0.0.1:{srv.port}/v2/predict/text",
                },
            )
            self.assertEqual(res.returncode, 1, res.stdout + res.stderr)
            data = json.loads(res.stdout)
            self.assertEqual(data["detector"]["provider"], "gptzero")
            self.assertTrue(data["detector"]["flagged"])

        for detector, var in [
            ("pangram", "PANGRAM_API_KEY"),
            ("gptzero", "GPTZERO_API_KEY"),
        ]:
            res = run_check(
                "--platform",
                "blog",
                "--detector",
                detector,
                stdin="Plain text.",
                env_override={var: None},
            )
            self.assertEqual(res.returncode, 2)
            self.assertIn(var, res.stderr)


if __name__ == "__main__":
    unittest.main()
