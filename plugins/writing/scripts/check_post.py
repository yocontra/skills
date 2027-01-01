#!/usr/bin/env python3
"""Pre-flight rule and prose-pattern checker for HN, Lobsters, and blog drafts.

Screens human-written drafts for platform rule violations, tracking traps, and
common machine-prose tells before submission. Optionally queries Pangram or
GPTZero when an API key is configured in the environment.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import statistics
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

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

CLICHE_PATTERNS = [
    r"\bdelve\b",
    r"\bpivotal\b",
    r"\bevolving landscape\b",
    r"\btestament to\b",
    r"\btapestry\b",
    r"\bin today's fast-paced\b",
    r"\bin conclusion\b",
    r"\bserves as a\b",
    r"\bit is important to note\b",
    r"\bgame-?changer\b",
    r"\bseamlessly\b",
    r"\bempower\b",
    r"\bcutting-edge\b",
    r"\bmission-critical\b",
    r"\bthe future of [^.\n]{1,40} is bright\b",
]

NEGATIVE_PARALLEL_PATTERNS = [
    r"\bit(?:'s| is) not just [^.\n]{1,80},\s*it(?:'s| is)\b",
    r"\bnot only [^.\n]{1,80},\s*but also\b",
]

TRANSITION_RE = re.compile(
    r"\b(moreover|furthermore|additionally|consequently|nevertheless)\b",
    re.IGNORECASE,
)
LISTICLE_RE = re.compile(
    r"^\d+\s+(ways|reasons|things|tips|lessons|tricks|secrets)\b",
    re.IGNORECASE,
)
SITE_SUFFIX_RE = re.compile(r"\s[|–—]\s[A-Za-z0-9.\- ]{2,30}$")
FENCED_CODE_RE = re.compile(r"```.*?```|~~~.*?~~~", re.DOTALL)
INLINE_CODE_RE = re.compile(r"`[^`\n]+`")
BOLD_BULLET_RE = re.compile(r"^\s*[-*]\s+\*\*[^*]+\*\*:")
EM_DASH_RE = re.compile(r"—| -- ")
SENTENCE_SPLIT_RE = re.compile(r"[.!?]+(?:\s+|$)")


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
    return INLINE_CODE_RE.sub("CODE", without_fences)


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


def check_body(
    raw_text: str,
    findings: list[dict[str, str]],
) -> dict[str, Any]:
    cleaned = strip_code(raw_text)
    words = re.findall(r"\b[\w'-]+\b", cleaned)
    word_count = len(words)
    metrics: dict[str, Any] = {
        "word_count": word_count,
        "em_dash_count": 0,
        "cliche_hits": [],
        "transition_count": 0,
        "max_bold_bullet_run": 0,
        "sentence_count": 0,
        "sentence_length_cv": None,
    }
    if word_count == 0:
        return metrics

    cliche_hits: list[str] = []
    for pat in CLICHE_PATTERNS:
        m = re.search(pat, cleaned, re.IGNORECASE)
        if m:
            cliche_hits.append(m.group(0))
    metrics["cliche_hits"] = cliche_hits
    if cliche_hits:
        add_finding(
            findings,
            "WARN",
            "ai_cliche",
            f"Common AI cliché phrasing found: {', '.join(cliche_hits)}.",
        )

    for pat in NEGATIVE_PARALLEL_PATTERNS:
        m = re.search(pat, cleaned, re.IGNORECASE)
        if m:
            add_finding(
                findings,
                "WARN",
                "negative_parallelism",
                f"Formulaic negative-parallelism phrasing found: '{m.group(0)}'.",
            )
            break

    em_dash_count = len(EM_DASH_RE.findall(cleaned))
    metrics["em_dash_count"] = em_dash_count
    if (word_count >= 40 and (em_dash_count / word_count) * 100 > 1.5) or (
        word_count < 200 and em_dash_count >= 3
    ):
        add_finding(
            findings,
            "WARN",
            "em_dash_density",
            f"High em-dash density ({em_dash_count} in {word_count} words).",
        )

    max_run = 0
    cur_run = 0
    for line in cleaned.splitlines():
        if BOLD_BULLET_RE.match(line):
            cur_run += 1
            if cur_run > max_run:
                max_run = cur_run
        else:
            cur_run = 0
    metrics["max_bold_bullet_run"] = max_run
    if max_run >= 4:
        add_finding(
            findings,
            "WARN",
            "bold_bullet_wall",
            f"Consecutive bold-lead-in bullets detected ({max_run} lines).",
        )

    transition_count = len(TRANSITION_RE.findall(cleaned))
    metrics["transition_count"] = transition_count
    if (word_count < 600 and transition_count >= 3) or (
        word_count >= 600 and (transition_count / word_count) * 600 >= 5
    ):
        add_finding(
            findings,
            "WARN",
            "transition_stacking",
            f"Heavy formal transition stacking ({transition_count} in {word_count} words).",
        )

    sentence_lengths: list[int] = []
    for chunk in SENTENCE_SPLIT_RE.split(cleaned):
        s_words = re.findall(r"\b[\w'-]+\b", chunk)
        if len(s_words) >= 3:
            sentence_lengths.append(len(s_words))
    metrics["sentence_count"] = len(sentence_lengths)
    if len(sentence_lengths) >= 6:
        mean_len = statistics.mean(sentence_lengths)
        if mean_len > 0:
            cv = statistics.pstdev(sentence_lengths) / mean_len
            metrics["sentence_length_cv"] = round(cv, 3)
            if cv < 0.25:
                add_finding(
                    findings,
                    "WARN",
                    "low_burstiness",
                    f"Uniform sentence length (CV={cv:.2f} across {len(sentence_lengths)} sentences).",
                )

    return metrics


def call_detector(detector: str, cleaned_text: str) -> dict[str, Any]:
    if not cleaned_text.strip():
        raise ValueError("Cannot run --detector on empty body text.")

    if detector == "pangram":
        env_var = "PANGRAM_API_KEY"
        api_key = os.environ.get(env_var, "").strip()
        if not api_key:
            raise ValueError(
                f"Set {env_var} in the environment to use --detector pangram."
            )
        endpoint = os.environ.get("PANGRAM_API_URL", "https://text.api.pangram.com")
        payload = {"text": cleaned_text}
        headers = {"Content-Type": "application/json", "x-api-key": api_key}
    elif detector == "gptzero":
        env_var = "GPTZERO_API_KEY"
        api_key = os.environ.get(env_var, "").strip()
        if not api_key:
            raise ValueError(
                f"Set {env_var} in the environment to use --detector gptzero."
            )
        endpoint = os.environ.get(
            "GPTZERO_API_URL", "https://api.gptzero.me/v2/predict/text"
        )
        payload = {"document": cleaned_text}
        headers = {"Content-Type": "application/json", "x-api-key": api_key}
    else:
        raise ValueError(f"Unsupported detector: {detector}")

    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"{detector} API returned HTTP {exc.code}.") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"{detector} API request failed: {exc.reason}.") from exc

    return {"provider": detector, "advisory": True, "response": body}


def read_body(file_path: str | None) -> str:
    if file_path:
        return Path(file_path).read_text(encoding="utf-8")
    if not sys.stdin.isatty():
        return sys.stdin.read()
    return ""


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Pre-flight rule and prose-pattern check for human-written HN, "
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
        choices=["pangram", "gptzero"],
        help="Optional advisory statistical detector API (requires env API key).",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit JSON output.",
    )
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
    metrics = check_body(raw_body, findings)

    detector_result: dict[str, Any] | None = None
    if args.detector:
        try:
            detector_result = call_detector(args.detector, strip_code(raw_body))
        except (ValueError, RuntimeError) as exc:
            if args.json:
                print(
                    json.dumps(
                        {
                            "status": "error",
                            "platform": args.platform,
                            "findings": findings,
                            "metrics": metrics,
                            "detector_error": str(exc),
                        },
                        indent=2,
                    )
                )
            else:
                print(f"ERROR: {exc}", file=sys.stderr)
            return 2

    has_error = any(f["severity"] == "ERROR" for f in findings)
    has_warn = any(f["severity"] == "WARN" for f in findings)
    status = "error" if has_error else ("warn" if has_warn else "ok")
    exit_code = 2 if has_error else (1 if has_warn else 0)

    if args.json:
        out: dict[str, Any] = {
            "status": status,
            "platform": args.platform,
            "findings": findings,
            "metrics": metrics,
        }
        if detector_result is not None:
            out["detector"] = detector_result
        print(json.dumps(out, indent=2))
        return exit_code

    print(f"check_post ({args.platform}): {status.upper()}")
    for f in findings:
        print(f"  [{f['severity']}] {f['code']}: {f['message']}")
    if detector_result is not None:
        print(
            f"  [ADVISORY] {detector_result['provider']}: "
            f"{json.dumps(detector_result['response'])}"
        )
    if not findings and detector_result is None:
        print("  No rule violations or common AI-prose tells detected.")
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
