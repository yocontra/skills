---
name: mobile-ml
effort: medium
description: "On-device mobile ML optimization and quantization. Use for Core ML/ANE (coremltools, split einsum, palettization, stateful KV cache, Foundation Models), Android NPU/GPU/CPU (ExecuTorch QNN/NeuroPilot/Exynos/XNNPACK, LiteRT, LiteRT-LM, ORT Mobile, Gemini Nano), GGUF/llama.cpp, AWQ, GPTQ, ONNX, and phone RAM/KV-cache sizing."
---

$ARGUMENTS

# Mobile ML optimization and quantization

Run inference fast and within memory on phones and Apple silicon. Pick the target runtime from the request and project files, budget memory before choosing bit widths, export or quantize with the runtime's own backend flow, verify quality against FP16, and profile on real hardware.

## Target router

| Target / task | Use | Reference |
|---|---|---|
| Apple iOS/macOS (`coremltools`, ANE placement, `.mlpackage`, palettization/A8W4, split einsum, `MLComputePlan`, `FoundationModels`) | Core ML & ANE pipeline | [references/coreml-ane.md](references/coreml-ane.md) |
| Android NPU/GPU/CPU (`ExecuTorch` `.pte` for QNN/NeuroPilot/Exynos/XNNPACK, `LiteRT`, `LiteRT-LM`, `ONNX Runtime Mobile`, `Gemini Nano`, `ETRecord`/`Perfetto`) | Android backend export, fallback, and profiling | [references/android-npu.md](references/android-npu.md) |
| Cross-platform checkpoints & sizing (`GGUF`/`llama.cpp`, `AWQ`, `GPTQ`, `ONNX` quantization, RAM/KV cache math, quality delta gates) | Format quantization and memory budgeting | [references/quantization-formats.md](references/quantization-formats.md) |

Install only the target's host tools: `pip install coremltools`; `pip install executorch`; `pip install litert-torch`; `pip install gptqmodel`; `brew install llama.cpp` (`convert_hf_to_gguf.py` comes from the llama.cpp repo). Vendor NPU SDKs (QNN, NeuroPilot, Exynos) are separate vendor downloads.

## Universal rules

- **Deprecation blocklist:**
  - **Android NNAPI:** deprecated; delegate directly via ExecuTorch backends or LiteRT `CompiledModel`.
  - **MediaPipe LLM Inference (`com.google.mediapipe:tasks-genai`):** deprecated on Android and iOS; use **LiteRT-LM** (`.litertlm`).
  - **`ai-edge-torch`:** renamed to **`litert-torch`**.
  - **AutoGPTQ and AutoAWQ:** unmaintained/deprecated; use **`gptqmodel`** (or **`llm-compressor`** for vLLM).
  - **`coremltools` ONNX frontend:** removed in 6.0; convert from PyTorch/TF/MIL, or run ONNX via ONNX Runtime's Core ML EP.
- **<50% physical RAM ceiling:** budget weights + KV cache + activations below 50% of device physical RAM. iOS terminates apps well before physical RAM runs out; budget Android is 4 GB, mid-range 6 GB.
- **No simulator or desktop benchmarks:** the iOS simulator runs CPU-only, and desktop GPUs hide mobile bandwidth, reshape, and NPU fallback penalties. Benchmark on target device tiers, including the CPU fallback path.
- **Speed limit before tuning:** estimate the decode ceiling as memory bandwidth ÷ bytes read per token (about the quantized weight size for a dense LLM, active experts only for MoE), using bandwidth measured on the device where possible. Report measured tok/s as a share of it. Far below the ceiling, look for CPU fallback, reshapes, or copies; near it, only fewer bytes per token or fewer target-model passes (speculative decoding) help. Change one thing, re-measure, and revert what gives no gain; stop near the ceiling or after three attempts in a row with no gain.
- **5+ minute thermal testing:** short bursts hide 40%+ thermal throttling after 10–30 seconds. Measure sustained inference over 5+ minutes.
- **FP16 baseline delta check:** evaluate the quantized model and the FP16 baseline on the identical eval set using the model type's metric (perplexity + task benchmarks for LLMs, CLIP/FID for diffusion, MOS/CER for TTS, WER for ASR).
