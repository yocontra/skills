#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = [
#   "torch>=2.2",
#   "transformers>=4.40",
#   "sentencepiece>=0.2",
#   "protobuf>=4.25",
# ]
# ///
"""Local neural AI text detector using desklib/ai-text-detector-v1.01 (DeBERTa-v3-large)."""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

os.environ.setdefault("TRANSFORMERS_VERBOSITY", "error")
os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

DEFAULT_MODEL = "desklib/ai-text-detector-v1.01"


def split_windows(
    text: str,
    window_words: int = 400,
    overlap_words: int = 50,
) -> list[tuple[int, int, str]]:
    words = text.split()
    if len(words) <= window_words + overlap_words:
        return [(0, len(words), text)]

    step = max(1, window_words - overlap_words)
    windows: list[tuple[int, int, str]] = []
    start = 0
    while start < len(words):
        end = min(len(words), start + window_words)
        chunk = " ".join(words[start:end])
        windows.append((start, end, chunk))
        if end >= len(words):
            break
        start += step
    return windows


def detect(
    text: str,
    model_id: str,
    threshold: float,
    max_len: int = 768,
) -> dict[str, Any]:
    import torch
    import torch.nn as nn
    from transformers import AutoConfig, AutoModel, AutoTokenizer, PreTrainedModel
    from transformers.utils import logging as hf_logging

    hf_logging.set_verbosity_error()

    class DesklibAIDetectionModel(PreTrainedModel):
        config_class = AutoConfig

        def __init__(self, config: Any) -> None:
            super().__init__(config)
            self.model = AutoModel.from_config(config)
            self.classifier = nn.Linear(config.hidden_size, 1)
            self.all_tied_weights_keys = {}
            self.init_weights()

        def forward(
            self,
            input_ids: Any,
            attention_mask: Any = None,
        ) -> dict[str, Any]:
            outputs = self.model(input_ids, attention_mask=attention_mask)
            last_hidden = outputs[0]
            mask = attention_mask.unsqueeze(-1).expand(last_hidden.size()).float()
            pooled = torch.sum(last_hidden * mask, dim=1) / torch.clamp(
                mask.sum(dim=1), min=1e-9
            )
            return {"logits": self.classifier(pooled)}

    if torch.backends.mps.is_available():
        device = torch.device("mps")
    elif torch.cuda.is_available():
        device = torch.device("cuda")
    else:
        device = torch.device("cpu")

    tokenizer = AutoTokenizer.from_pretrained(model_id)
    model = DesklibAIDetectionModel.from_pretrained(model_id)
    model.to(device)
    model.eval()

    chunks = split_windows(text)
    window_results: list[dict[str, Any]] = []
    probs: list[float] = []

    with torch.no_grad():
        for start_word, end_word, chunk in chunks:
            encoded = tokenizer(
                chunk,
                padding=True,
                truncation=True,
                max_length=max_len,
                return_tensors="pt",
            )
            input_ids = encoded["input_ids"].to(device)
            attention_mask = encoded["attention_mask"].to(device)
            logits = model(input_ids=input_ids, attention_mask=attention_mask)["logits"]
            prob = float(torch.sigmoid(logits).squeeze().item())
            probs.append(prob)
            window_results.append(
                {
                    "start_word": start_word,
                    "end_word": end_word,
                    "ai_probability": round(prob, 4),
                    "label": "AI" if prob >= threshold else "Human",
                }
            )

    max_prob = max(probs)
    mean_prob = sum(probs) / len(probs)
    label = "AI" if max_prob >= threshold else "Human"

    return {
        "provider": "desklib",
        "model": model_id,
        "device": str(device),
        "threshold": threshold,
        "ai_probability": round(max_prob, 4),
        "mean_probability": round(mean_prob, 4),
        "label": label,
        "flagged": label == "AI",
        "windows": window_results,
    }


def read_input(file_path: str | None) -> str:
    if file_path:
        return Path(file_path).read_text(encoding="utf-8")
    if not sys.stdin.isatty():
        return sys.stdin.read()
    return ""


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run local neural AI text detection (desklib/ai-text-detector-v1.01)."
    )
    parser.add_argument("--file", help="Path to text or Markdown file.")
    parser.add_argument("--model", default=DEFAULT_MODEL, help="Hugging Face model ID.")
    parser.add_argument(
        "--threshold",
        type=float,
        default=0.5,
        help="Probability threshold for AI classification (default: 0.5).",
    )
    parser.add_argument("--json", action="store_true", help="Emit JSON output.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        text = read_input(args.file).strip()
    except OSError as exc:
        print(f"ERROR: cannot read input: {exc}", file=sys.stderr)
        return 2

    if not text:
        print("ERROR: input text is empty.", file=sys.stderr)
        return 2

    try:
        result = detect(text, args.model, args.threshold)
    except Exception as exc:
        print(f"ERROR: detector failed: {exc}", file=sys.stderr)
        return 2

    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(
            f"{result['label']} (ai_probability={result['ai_probability']:.4f}, "
            f"mean={result['mean_probability']:.4f}, model={result['model']}, "
            f"device={result['device']})"
        )
    return 1 if result["flagged"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
