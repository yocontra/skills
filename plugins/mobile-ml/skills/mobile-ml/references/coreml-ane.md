# Core ML and Apple Neural Engine (ANE)

## Contents

- ANE mental model and hard limits
- Conversion and deployment targets
- Compute units and workload routing
- Compression (`coremltools.optimize.coreml`)
- Split einsum attention
- Stateful KV-cache models (iOS 18+)
- Profiling (`MLComputePlan`, Instruments, RSS)
- Apple Foundation Models (iOS 26+)

## ANE mental model and hard limits

The ANE is a convolution engine operating internally on `[1, C, 1, S]` (batch, channels, 1, spatial).

- **Tensor limits:** maximum 5D tensors, maximum **16,384** per dimension, and ~32 MB per tensor (larger tensors fall back to CPU/GPU). Large LLM vocab embeddings/projections (>16K channels) must be split into chunks or kept on GPU.
- **Program size:** models exceeding the maximum ANE program size must be split into chunks (ANEMLL automates this for LLMs).
- **Reshape/transpose penalty:** reshapes, transposes, and permutes force computation off the ANE.
- **ANE-friendly ops:** convolutions, matrix multiplications (mapped to conv), element-wise ops, channel-dim concatenation, pooling.
- **CPU/GPU fallbacks:** complex reshapes, gather/scatter, most recurrent ops (LSTM/GRU), dynamic shapes (`RangeDim`), unsupported activations.

## Conversion and deployment targets

- **`torch.jit.trace` + `ct.convert`** is the stable path with full op coverage; keep `.mlpackage` as the source artifact.
- **`torch.export`** auto-infers shapes and supports `torch.export.Dim()`, but covers fewer ops: fall back to `torch.jit.trace` if an op fails. `coremltools` 9.0 is tested up to PyTorch 2.7; for other releases, check the release notes.
- **No ONNX frontend:** `coremltools` dropped ONNX in 6.0. Convert from PyTorch/TF/MIL, or use ONNX Runtime with the Core ML execution provider.
- **Shapes:** use fixed shapes (`ct.TensorType(shape=(...))`) for ANE, `ct.EnumeratedShapes` when a few fixed sizes are needed, and `ct.RangeDim` only for GPU/CPU targets (flexible shapes often prevent ANE execution).
- **Compile:** `xcrun coremlcompiler compile model.mlpackage output_dir/`. The compiled `.mlmodelc` is tied to the compilation host's macOS version; keep `.mlpackage` and recompile after OS updates.
- **Deployment targets:**
  - `ct.target.iOS16`: `mlprogram` format, basic ANE ops.
  - `ct.target.iOS17`: `MLComputePlan`, expanded op set.
  - `ct.target.iOS18`: stateful KV-cache models, `per_grouped_channel` palettization, `enable_per_channel_scale`, INT4, `per_block` quantization, and `joint_compression`. Passing an `iOS17` model to those compression APIs raises a `ValueError`.

## Compute units and workload routing

Set `MLModelConfiguration().computeUnits` (`.all` is default):

| Workload | `computeUnits` | Notes |
|---|---|---|
| LLM prefill | `.cpuAndNeuralEngine` | Bulk matmul suits ANE |
| LLM decode | `.cpuAndGPU` | Sequential single-token generation suits GPU |
| Diffusion UNet | `.cpuAndNeuralEngine` | Pair with split einsum attention; fixed shapes; 4-bit palettization |
| Diffusion VAE | `.cpuAndGPU` or `.all` | GroupNorm/SiLU fall back off ANE; decoder may need FP32 for color accuracy |
| Diffusion text encoder | `.all` | Small; let Core ML choose |
| TTS / ASR (LSTM/GRU) | `.cpuOnly` or `.all` | Recurrent ops rarely run on ANE; use fixed streaming chunks (e.g. 512 samples = 32 ms @ 16 kHz) |
| Audio STFT / iSTFT | Accelerate (`vDSP`) in Swift | Do not convert signal processing to Core ML |
| Vision CNN | `.cpuAndNeuralEngine` | Conv-heavy, ideal for ANE |

**Diffusion memory tip:** run text encoder -> unload -> UNet -> unload -> VAE sequentially (~300–500 MB UNet peak for SD 1.5, ~1–2 GB for SDXL).
**LLM FP16 precision tip:** long sequences accumulate FP16 rounding error; consider FP32 for the final logits projection.
**ANEMLL (ANE LLMs):** converts Llama 3.2, Qwen 3, Gemma 3, DeepSeek R1 into ANE-sized chunks (`./anemll/utils/convert_model.sh --model ... --context 4096 --batch 64 --chunk 1 --lut2 6 --lut3 6`, macOS Sequoia+, Apple silicon, Python 3.9–3.11). 8B at LUT-6 (~6 GB) suits Macs/high-RAM devices; 1B–3B is the practical iPhone range.

## Compression (`coremltools.optimize.coreml`)

Rules across all paths:
1. Convert with `minimum_deployment_target=ct.target.iOS18` or later.
2. Load `.mlpackage` with `compute_units=ct.ComputeUnit.CPU_ONLY` before palettizing and calling `.save()` (the ANE can hang during `.save()`).
3. Compress the `.mlpackage` **before** compiling to `.mlmodelc` so the compiler keeps palettization metadata.
4. Measure quality against the FP16 baseline on the project's eval set.

```python
import coremltools as ct
import coremltools.optimize.coreml as cto

model = ct.models.MLModel("model.mlpackage", compute_units=ct.ComputeUnit.CPU_ONLY)

# 1. Best for ANE: 4-bit k-means palettization
pal_cfg = cto.OptimizationConfig(
    global_config=cto.OpPalettizerConfig(
        mode="kmeans",
        nbits=4,                          # {1, 2, 3, 4, 6, 8}; weight_threshold defaults to 2048
        granularity="per_grouped_channel",
        group_size=16,                    # smaller = better quality than default 32
        enable_per_channel_scale=True,
    )
)
palettized = cto.palettize_weights(model, pal_cfg)
palettized.save("model_palettized.mlpackage")

# 2. Best for GPU: INT4 per-block linear quantization
gpu_cfg = cto.OptimizationConfig(
    global_config=cto.OpLinearQuantizerConfig(
        mode="linear_symmetric", dtype="int4", granularity="per_block", block_size=32,
    )
)
gpu_quantized = cto.linear_quantize_weights(model, gpu_cfg)

# 3. Joint compression (A8W4, A17 Pro / M4+): INT8 per_tensor on top of palettized model
# Requires granularity="per_tensor" and an iOS18+ model; triggers ~2x faster int8xint8 ANE path on A17 Pro / M4+.
joint_cfg = cto.OptimizationConfig(
    global_config=cto.OpLinearQuantizerConfig(
        mode="linear_symmetric", dtype="int8", granularity="per_tensor",
    )
)
a8w4 = cto.linear_quantize_weights(palettized, joint_cfg, joint_compression=True)
a8w4.save("model_a8w4.mlpackage")
```

## Split einsum attention

Standard attention (`bnqd,bnkd->bnqk`) relies on reshapes/transposes that push execution off the ANE. Split einsum reformulates attention to `[B, dim, heads, seq]` 4D conv-like ops (`bchq,bchk->bqk` / `bqk,bchk->bchq`), giving ~2–4x ANE attention speedup.

- **Not a `coremltools` flag:** split einsum comes from Apple's `ml-stable-diffusion` conversion (`--attention-implementation`) or a manual attention rewrite (do permutes once at model boundaries).
- **SD 1.5 / 2.x UNet & custom transformers:** use `SPLIT_EINSUM_V2` (10–30% faster on mobile ANE by processing multiple heads together) or the manual per-head chunk rewrite.
- **SDXL UNet:** use `SPLIT_EINSUM` for iPhone/iPad (`.cpuAndNeuralEngine`) and `ORIGINAL` for Mac GPU (`.cpuAndGPU`). Never use `SPLIT_EINSUM_V2` on SDXL — its compile time is prohibitive.

## Stateful KV-cache models (iOS 18+)

Register KV buffers in PyTorch (`self.register_buffer("k_cache", ...)`), pass matching `ct.StateType(wrapped_type=ct.TensorType(shape=...), name="k_cache")` in `ct.convert(..., states=[k_state, v_state], minimum_deployment_target=ct.target.iOS18)`, then in Swift call `let state = model.makeState()` and `try model.prediction(from: input, using: state)`. The same pattern holds recurrent state for streaming audio.

## Profiling (`MLComputePlan`, Instruments, RSS)

- **`MLComputePlan` (iOS 17+ / macOS 14+):** `try await MLComputePlan.load(contentsOf: modelURL, configuration: config)` inspects `plan.deviceUsage(for: op)?.preferred` (`.cpu`, `.gpu`, `.neuralEngine`) and `plan.estimatedCost(of: op)?.weight`. Summarize counts and cost share per device; look for unexpected CPU ops and reshape/transpose chains breaking ANE execution.
- **Instruments Core ML template:** inspect compute-unit switches, memory spikes, and ANE utilization gaps on real hardware (never the simulator, which runs CPU-only).
- **Resident memory:** read `mach_task_basic_info` via `task_info(..., MACH_TASK_BASIC_INFO, ...)` to log peak RSS in MB.

## Apple Foundation Models (iOS 26+)

`FoundationModels` provides a built-in ~3B on-device model on Apple Intelligence devices (`SystemLanguageModel.default.availability` -> `.available` / `.unavailable(let reason)`).

- Use `LanguageModelSession()` with `respond(to:)` / `streamResponse(to:)`, `@Generable` + `@Guide` for typed structured output, and the `Tool` protocol (`call(arguments:)`) for tool calling.
- Choose Foundation Models for general text tasks, prototyping, supported languages (`SystemLanguageModel.default.supportedLanguages`), and iOS 26+ Apple Intelligence targets; choose a custom Core ML model for domain specialization, fine-tuned behavior, custom architectures, unsupported languages, or older OS/devices.
