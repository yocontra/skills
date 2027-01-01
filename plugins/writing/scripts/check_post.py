#!/usr/bin/env python3
"""Pre-flight submission check for HN, Lobsters, and blog drafts.

Runs hard platform title/URL rules and real neural AI text detection via:
1. Pangram v3 REST API (when PANGRAM_API_KEY is set),
2. GPTZero v2 API (when GPTZERO_API_KEY is set), or
3. Local desklib/ai-text-detector-v1.01 via `uv run` (zero-key default).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
DETECT_SCRIPT = SCRIPT_DIR / "detect_ai.py"

SHORTENER_HOSTS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "is.gd",
    "buff.ly",
    "rb.gy",
}

FORGE_HOSTS = {
    "github.com",
    "gitlab.com",
    "codeberg.org",
    "bitbucket.org",
    "sr.ht",
    "sourceforge.net",
}

TRACKING_KEYS = {"fbclid", "gclid", "si", "trk", "ref", "src"}

HYPE_PATTERNS = [
    r"\brevolutionary\b",
    r"\bblazingly\b",
    r"\bgame-?changer\b",
    r"\bseamless(?:ly)?\b",
    r"\bgroundbreaking\b",
    r"\bunleash\b",
    r"\bsupercharge\b",
    r"\bworld's first\b",
    r"(?<!\w)#1(?!\w)",
    r"\bultimate\b",
    r"\binsane\b",
    r"\bmind-?blowing\b",
]

LISTICLE_RE = re.compile(
    r"^\d+\s+(ways|reasons|things|tips|lessons|tricks|secrets)\b",
    re.IGNORECASE,
)
SITE_SUFFIX_RE = re.compile(r"\s[|–—]\s[A-Za-z0-9.\- ]{2,30}$")
FENCED_CODE_RE = re.compile(r"```.*?```|~~~.*?~~~", re.DOTALL)
INLINE_CODE_RE = re.compile(r"`[^`\n]+`")


def add_finding(
    findings: list[dict[str, str]],
    severity: str,
    code: str,
    message: str,
) -> None:
    findings.append({"severity": severity, "code": code, "message": message})


def has_emoji_or_dingbat(text: str) -> bool:
    for ch in text:
        cp = ord(ch)
        if cp >= 0x1F300 or 0x2600 <= cp <= 0x27BF:
            return True
    return False


def strip_code(text: str) -> str:
    without_fences = FENCED_CODE_RE.sub("\n", text)
    return INLINE_CODE_RE.sub("", without_fences)


def check_title(
    title: str,
    platform: str,
    findings: list[dict[str, str]],
) -> None:
    if platform not in ("hn", "lobsters"):
        return
    clean = title.strip()
    if not clean:
        return

    if platform == "hn" and len(clean) > 80:
        add_finding(
            findings,
            "ERROR",
            "title_too_long",
            f"HN title exceeds 80-character limit ({len(clean)} chars).",
        )

    if "!" in clean:
        add_finding(
            findings,
            "WARN",
            "title_exclamation",
            "Remove exclamation marks from factual submission titles.",
        )

    for pat in HYPE_PATTERNS:
        m = re.search(pat, clean, re.IGNORECASE)
        if m:
            add_finding(
                findings,
                "WARN",
                "title_hype",
                f"Hype or superlative term in title: '{m.group(0)}'.",
            )
            break

    if platform == "hn":
        if LISTICLE_RE.search(clean):
            add_finding(
                findings,
                "WARN",
                "title_listicle",
                "HN moderators typically crop gratuitous listicle numbers.",
            )
        if SITE_SUFFIX_RE.search(clean):
            add_finding(
                findings,
                "WARN",
                "title_site_suffix",
                "Strip trailing site or brand names from HN titles.",
            )

    if platform == "lobsters":
        if has_emoji_or_dingbat(clean):
            add_finding(
                findings,
                "ERROR",
                "lobsters_title_emoji",
                "Lobsters rejects titles containing emoji or dingbat symbols.",
            )
        if re.match(r"^ask\s+lobsters\b", clean, re.IGNORECASE):
            add_finding(
                findings,
                "ERROR",
                "lobsters_ask_prefix",
                "Lobsters rejects the 'Ask Lobsters' title prefix; use the ask tag.",
            )
        ascii_letters = [c for c in clean if c.isascii() and c.isalpha()]
        if len(ascii_letters) >= 8 and all(c.isupper() for c in ascii_letters):
            add_finding(
                findings,
                "ERROR",
                "lobsters_title_allcaps",
                "Lobsters rejects all-uppercase ASCII titles.",
            )


def check_url(
    url: str,
    platform: str,
    findings: list[dict[str, str]],
) -> None:
    parsed = urllib.parse.urlparse(url.strip())
    host = (parsed.hostname or "").lower()
    path = parsed.path or ""
    if not host:
        add_finding(
            findings,
            "ERROR",
            "invalid_url",
            f"URL is missing a host: '{url}'.",
        )
        return

    norm_host = host.removeprefix("www.")
    if norm_host == "news.ycombinator.com" and path.startswith("/item"):
        add_finding(
            findings,
            "ERROR",
            "hn_direct_item_url",
            "Do not share direct HN item URLs externally; link the primary article URL.",
        )

    if norm_host in SHORTENER_HOSTS:
        add_finding(
            findings,
            "ERROR",
            "url_shortener",
            f"URL shortener '{norm_host}' is blocked on HN and Reddit; use the canonical URL.",
        )

    params = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
    tracking_hits: list[str] = []
    lobsters_attr = False
    for key, values in params.items():
        lk = key.lower()
        if lk.startswith("utm_") or lk in TRACKING_KEYS:
            tracking_hits.append(key)
        if "lobsters" in lk or any("lobsters" in v.lower() for v in values):
            lobsters_attr = True

    if platform == "lobsters" and lobsters_attr:
        add_finding(
            findings,
            "ERROR",
            "lobsters_attribution_param",
            "Lobsters flags query parameters attributing traffic to Lobsters to moderators.",
        )
    elif tracking_hits:
        add_finding(
            findings,
            "WARN",
            "tracking_params",
            f"Strip tracking parameters from URL: {', '.join(sorted(set(tracking_hits)))}.",
        )

    if platform == "hn" and (
        norm_host == "medium.com" or norm_host.endswith(".medium.com")
    ):
        add_finding(
            findings,
            "WARN",
            "hn_weak_domain",
            "medium.com carries a default HN site penalty; prefer a personal domain or GitHub.",
        )

    if platform == "lobsters" and norm_host in FORGE_HOSTS:
        parts = [p for p in path.split("/") if p]
        if len(parts) >= 2:
            add_finding(
                findings,
                "ERROR",
                "lobsters_forge_url",
                "Lobsters blocks direct code forge repo, issue, and PR URLs; link a technical write-up.",
            )


def _http_json(
    url: str,
    headers: dict[str, str],
    payload: dict[str, Any] | None = None,
    timeout: int = 30,
) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    method = "POST" if payload is not None else "GET"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"API returned HTTP {exc.code} for {url}.") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"API request failed: {exc.reason}.") from exc


def call_pangram(cleaned_text: str, threshold: float) -> dict[str, Any]:
    api_key = os.environ.get("PANGRAM_API_KEY", "").strip()
    if not api_key:
        raise ValueError("Set PANGRAM_API_KEY in the environment to use Pangram.")

    base_url = os.environ.get(
        "PANGRAM_API_URL", "https://text.external-api.pangram.com"
    ).rstrip("/")
    headers = {"Content-Type": "application/json", "x-api-key": api_key}

    created = _http_json(
        f"{base_url}/task",
        headers=headers,
        payload={"text": cleaned_text},
    )
    if created.get("stage") == "STAGE_SUCCESS":
        result = created
    else:
        task_id = created.get("task_id")
        if not task_id:
            raise RuntimeError("Pangram /task response did not return a task_id.")
        deadline = time.monotonic() + 45.0
        delay = 0.25
        result = {}
        while time.monotonic() < deadline:
            polled = _http_json(f"{base_url}/task/{task_id}", headers=headers)
            stage = polled.get("stage")
            if stage == "STAGE_SUCCESS":
                result = polled
                break
            if stage == "STAGE_FAILED":
                raise RuntimeError("Pangram detection task failed.")
            time.sleep(delay)
            delay = min(2.0, delay * 1.5)
        if not result:
            raise RuntimeError("Pangram detection task timed out.")

    frac_human = float(result.get("fraction_human") or 0.0)
    frac_assisted = float(result.get("fraction_ai_assisted") or 0.0)
    frac_ai = float(result.get("fraction_ai") or 0.0)
    ai_prob = round(min(1.0, frac_ai + frac_assisted), 4)
    prediction = result.get("prediction_short") or result.get("headline") or "Unknown"
    flagged_windows = [
        {
            "start_index": w.get("start_index"),
            "end_index": w.get("end_index"),
            "label": w.get("label"),
            "confidence": w.get("confidence"),
            "ai_assistance_score": w.get("ai_assistance_score"),
        }
        for w in (result.get("windows") or [])
        if str(w.get("label", "")).lower() != "human"
    ]
    return {
        "provider": "pangram",
        "prediction": prediction,
        "fraction_human": round(frac_human, 4),
        "fraction_ai_assisted": round(frac_assisted, 4),
        "fraction_ai": round(frac_ai, 4),
        "ai_probability": ai_prob,
        "threshold": threshold,
        "flagged": ai_prob >= threshold,
        "windows": flagged_windows,
    }


def call_gptzero(cleaned_text: str, threshold: float) -> dict[str, Any]:
    api_key = os.environ.get("GPTZERO_API_KEY", "").strip()
    if not api_key:
        raise ValueError("Set GPTZERO_API_KEY in the environment to use GPTZero.")

    endpoint = os.environ.get(
        "GPTZERO_API_URL", "https://api.gptzero.me/v2/predict/text"
    )
    headers = {"Content-Type": "application/json", "x-api-key": api_key}
    body = _http_json(endpoint, headers=headers, payload={"document": cleaned_text})

    docs = body.get("documents") or []
    doc = docs[0] if docs else body
    ai_prob = float(doc.get("completely_generated_prob") or 0.0)
    prediction = doc.get("predicted_class") or (
        "AI" if ai_prob >= threshold else "Human"
    )
    return {
        "provider": "gptzero",
        "prediction": prediction,
        "ai_probability": round(ai_prob, 4),
        "threshold": threshold,
        "flagged": ai_prob >= threshold,
    }


def call_desklib(cleaned_text: str, threshold: float) -> dict[str, Any]:
    uv = shutil.which("uv")
    if not uv:
        raise RuntimeError(
            "Install uv (or set PANGRAM_API_KEY / GPTZERO_API_KEY) to run local detection."
        )
    if not DETECT_SCRIPT.is_file():
        raise RuntimeError(f"Missing local detector script: {DETECT_SCRIPT}")

    proc = subprocess.run(
        [
            uv,
            "run",
            "-q",
            "--script",
            str(DETECT_SCRIPT),
            "--json",
            "--threshold",
            str(threshold),
        ],
        input=cleaned_text,
        text=True,
        capture_output=True,
    )
    if proc.returncode not in (0, 1):
        detail = (proc.stderr or proc.stdout).strip().splitlines()[-1:] or [
            "unknown error"
        ]
        raise RuntimeError(f"Local desklib detector failed: {detail[0]}")

    try:
        return json.loads(proc.stdout)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Invalid JSON from local desklib detector: {exc}") from exc


def select_detector(choice: str) -> str:
    if choice != "auto":
        return choice
    if os.environ.get("PANGRAM_API_KEY", "").strip():
        return "pangram"
    if os.environ.get("GPTZERO_API_KEY", "").strip():
        return "gptzero"
    return "desklib"


def run_detector(
    choice: str,
    cleaned_text: str,
    threshold: float,
) -> dict[str, Any]:
    provider = select_detector(choice)
    if provider == "pangram":
        return call_pangram(cleaned_text, threshold)
    if provider == "gptzero":
        return call_gptzero(cleaned_text, threshold)
    if provider == "desklib":
        return call_desklib(cleaned_text, threshold)
    raise ValueError(f"Unsupported detector: {provider}")


def read_body(file_path: str | None) -> str:
    if file_path:
        return Path(file_path).read_text(encoding="utf-8")
    if not sys.stdin.isatty():
        return sys.stdin.read()
    return ""


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Pre-flight title/URL rules and neural AI text detection for HN, "
            "Lobsters, and blog drafts."
        )
    )
    parser.add_argument(
        "--platform",
        choices=["hn", "lobsters", "blog", "generic"],
        default="hn",
        help="Target platform rules (default: hn).",
    )
    parser.add_argument("--title", help="Submission or article title.")
    parser.add_argument("--url", help="Submission URL.")
    parser.add_argument("--file", help="Path to draft Markdown or text file.")
    parser.add_argument(
        "--detector",
        choices=["auto", "pangram", "gptzero", "desklib", "none"],
        default="auto",
        help="AI detector backend (default: auto -> Pangram, GPTZero, or local desklib).",
    )
    parser.add_argument(
        "--threshold",
        type=float,
        default=0.5,
        help="AI probability threshold for flagging (default: 0.5).",
    )
    parser.add_argument("--json", action="store_true", help="Emit JSON output.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    findings: list[dict[str, str]] = []

    try:
        raw_body = read_body(args.file)
    except OSError as exc:
        print(f"ERROR: cannot read file '{args.file}': {exc}", file=sys.stderr)
        return 2

    if args.title:
        check_title(args.title, args.platform, findings)
    if args.url:
        check_url(args.url, args.platform, findings)

    cleaned_body = strip_code(raw_body).strip()
    detector_result: dict[str, Any] | None = None
    if args.detector != "none" and cleaned_body:
        try:
            detector_result = run_detector(args.detector, cleaned_body, args.threshold)
        except (ValueError, RuntimeError) as exc:
            if args.json:
                print(
                    json.dumps(
                        {
                            "status": "error",
                            "platform": args.platform,
                            "findings": findings,
                            "detector_error": str(exc),
                        },
                        indent=2,
                    )
                )
            else:
                print(f"ERROR: {exc}", file=sys.stderr)
            return 2

    flagged_ai = bool(detector_result and detector_result.get("flagged"))
    has_error = any(f["severity"] == "ERROR" for f in findings)
    has_warn = any(f["severity"] == "WARN" for f in findings) or flagged_ai
    status = "error" if has_error else ("warn" if has_warn else "ok")
    exit_code = 2 if has_error else (1 if has_warn else 0)

    if args.json:
        out: dict[str, Any] = {
            "status": status,
            "platform": args.platform,
            "findings": findings,
        }
        if detector_result is not None:
            out["detector"] = detector_result
        print(json.dumps(out, indent=2))
        return exit_code

    print(f"check_post ({args.platform}): {status.upper()}")
    for f in findings:
        print(f"  [{f['severity']}] {f['code']}: {f['message']}")
    if detector_result is not None:
        provider = detector_result["provider"]
        prob = detector_result.get("ai_probability", 0.0)
        label = detector_result.get("prediction") or detector_result.get("label")
        tag = "FLAGGED" if flagged_ai else "OK"
        print(f"  [{tag}] {provider}: {label} (ai_probability={prob:.4f})")
        if provider == "pangram":
            print(
                f"    human={detector_result['fraction_human']:.2f} "
                f"ai_assisted={detector_result['fraction_ai_assisted']:.2f} "
                f"ai={detector_result['fraction_ai']:.2f}"
            )
        elif provider == "desklib":
            print(
                f"    model={detector_result['model']} "
                f"device={detector_result['device']} "
                f"mean={detector_result['mean_probability']:.4f}"
            )
    elif not findings:
        print("  No rule violations detected.")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
