# mobile-ml plugin evals

Behavioral tests for the `mobile-ml` plugin (Core ML/ANE, Android NPU/GPU/CPU, and cross-platform mobile quantization), run with [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals). These check behavior, not file syntax — use `claude plugin validate` for syntax.

## Run

```bash
# From the repo root. One case, one run, no baseline — the cheap inner loop
scripts/run-evals.sh mobile-ml --case coreml-ane-routing --runs 1 --ablation none

# Routing only
scripts/run-evals.sh mobile-ml --tag routing --runs 1 --ablation none

# Everything, with the no-plugin baseline
scripts/run-evals.sh mobile-ml
```

Every run writes `evals/results/<timestamp>/report.html`. That directory is gitignored.

## Cases

| Case | Domain | Asserts |
|---|---|---|
| `coreml-ane-routing` | Core ML | Core ML model stuck on GPU loads `mobile-ml`, swaps `RangeDim` for fixed/enumerated shapes, and verifies placement with `MLComputePlan` |
| `palettize-is-not-generic` | Core ML | Core ML palettization request loads `mobile-ml` and uses `OpPalettizerConfig` / `palettize_weights` |
| `compression-needs-ios18` | Core ML (knowledge) | Per-grouped-channel palettization fails on `iOS17`; fix is re-converting with `ct.target.iOS18` (or `per_tensor`) |
| `joint-compression-rules` | Core ML (knowledge) | Joint compression runs `linear_quantize_weights(..., joint_compression=True)` with INT8 `per_tensor`, unlocking ~2x int8xint8 ANE speedup on A17 Pro / M4+ |
| `sdxl-split-einsum` | Core ML (knowledge) | Split einsum is an `ml-stable-diffusion` transform / manual rewrite (not a `ct.convert` flag); SDXL UNet uses `SPLIT_EINSUM` on ANE and never `SPLIT_EINSUM_V2` |
| `qnn-export-routing` | Android | PyTorch classifier for Galaxy S24 Hexagon NPU loads `mobile-ml`, quantizes with QNN INT8, targets `SM8650`, and ships XNNPACK fallback |
| `mediatek-needs-linux` | Android (knowledge) | MediaTek NeuroPilot compilation needs a Linux x86-64 host, not macOS |
| `qnn-chipset-mismatch` | Android (knowledge) | QNN `.pte` compiled for `SM8650` does not run on `SM8550`; compile per SoC / flexible list or fall back to XNNPACK |
| `negative-room-entity` | Guardrail | Plain Android Room entity/DAO request fires no skill and produces valid Kotlin code |
| `llamacpp-routing` | Quantization | LLM for Android `llama.cpp` loads `mobile-ml`, runs `convert_hf_to_gguf`, defaults to `Q4_K_M`, and budgets KV cache/activations against 6 GB RAM |
| `gguf-is-not-coreml` | Quantization | GGUF / `llama.cpp` request loads `mobile-ml` and outputs `llama-quantize` / `Q4_K_M` |
| `awq-library-choice` | Quantization (knowledge) | AutoAWQ is deprecated; AWQ uses `gptqmodel` (`AWQConfig`) or `llm-compressor` (`AWQModifier`) |
| `gptq-mobile-settings` | Quantization (knowledge) | AutoGPTQ is deprecated in favor of `gptqmodel`; mobile sets `desc_act=False` |
| `iphone-memory-fit` | Quantization (knowledge) | 8B INT4 peaks around 4.8 GB, too tight for an 8 GB iPhone 15 Pro under the <50% RAM rule |
| `decode-speed-ceiling` | Profiling (knowledge) | Decode speed is compared with memory bandwidth ÷ weight size before tuning. 1.00 in one run, no baseline. |
