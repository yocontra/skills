# Quantization formats, memory budgets, and quality gates

Use this reference for cross-platform weight quantization (`AWQ`, `GPTQ`, `GGUF`, `ONNX`), phone memory sizing, and FP16 comparison gates. For Core ML palettization/joint compression see [coreml-ane.md](coreml-ane.md); for ExecuTorch backend quantizers see [android-npu.md](android-npu.md).

## AWQ and GPTQ (`gptqmodel` / `llm-compressor`)

Both **AutoAWQ** and **AutoGPTQ** are deprecated/unmaintained. Use **`gptqmodel`** (runs both AWQ and GPTQ with the same load/quantize/save flow), or **`llm-compressor`** (`AWQModifier`) when targeting vLLM serving.

- **AWQ over GPTQ for mobile LLMs:** preserves salient weights by activation magnitude (minutes vs hours to quantize, keeps >99% FP16 task accuracy, generalizes better than the Hessian fit on calibration samples in GPTQ). Use GEMM (default) for long contexts and batches up to ~8; GEMV is ~20% faster at batch 1 but degrades on long contexts.

```python
from gptqmodel import AWQConfig, GPTQConfig, GPTQModel

# AWQ
awq_cfg = AWQConfig(bits=4, group_size=128)  # 64/32 improve quality at slightly larger size
model = GPTQModel.load("meta-llama/Llama-3.1-8B", awq_cfg)
model.quantize(calibration_dataset, batch_size=1)
model.save("llama-3.1-8b-awq")

# GPTQ for mobile: set desc_act=False (default in GPTQModel alongside act_group_aware=True)
# desc_act=True gains only ~0.05 ppl while making inference sequential and breaking Marlin/ExLlama kernels.
gptq_cfg = GPTQConfig(bits=4, group_size=128, desc_act=False)
```

## GGUF / `llama.cpp`

```bash
# 1. HuggingFace -> F16 GGUF
python convert_hf_to_gguf.py /path/to/hf-model --outtype f16 --outfile model-f16.gguf

# 2. Quantize (default mobile sweet spot: Q4_K_M)
llama-quantize model-f16.gguf model-q4km.gguf Q4_K_M

# Optional importance matrix (required for IQ1/IQ2, recommended for IQ4_XS and low-bit K types)
llama-imatrix -m model-f16.gguf -f calibration.txt -o imatrix.gguf
llama-quantize --imatrix imatrix.gguf model-f16.gguf model-iq4xs.gguf IQ4_XS
```

| Type | BPW | Size (8B) | Use |
|---|---|---|---|
| `Q8_0` | 8.50 | 7.95 GiB | Near-lossless when RAM allows |
| `Q6_K` | 6.56 | 6.14 GiB | High quality, moderate savings |
| `Q5_K_M` | 5.70 | 5.33 GiB | Quality over size |
| `Q4_K_M` | 4.89 | 4.58 GiB | Default mobile recommendation |
| `Q4_K_S` | 4.67 | 4.36 GiB | Tighter RAM budget |
| `IQ4_XS` | 4.46 | 4.17 GiB | Smallest strong 4-bit (use `llama-imatrix`) |
| `Q3_K_M` | 4.00 | 3.74 GiB | Noticeable quality drop |
| `Q2_K` | 3.16 | 2.95 GiB | Last resort, heavy degradation |

## ONNX Runtime quantization & graph optimization

- **Quantization:** `quantize_dynamic("model.onnx", "model_int8.onnx", weight_type=QuantType.QInt8)` (no calibration) or `quantize_static(..., calibration_data_reader=..., quant_format=QuantFormat.QDQ, per_channel=True)` (QDQ format required for NPU/GPU delegates).
- **Graph optimization (`optimum-onnx[onnxruntime]`):** `optimum-cli export onnx --model <id> --optimize O2 ./output/`. Note `O1`–`O4` do **not** quantize (`O1` general, `O2` transformer fusions, `O3` GELU approx), and `O4` (FP16 mixed precision) requires `--device cuda` — not for mobile CPU/NPU.

## Memory estimation and device budgets

```text
Weight memory = parameters * bytes_per_param   (FP32: 4, FP16: 2, INT8: 1, INT4: 0.5)
KV cache      = 2 * layers * kv_heads * head_dim * seq_len * bytes_per_element
Peak memory  ~= weight_memory * 1.2            (floor; activations alone can add 20–50%)
```

| Model size | FP16 | INT8 | INT4 | Peak (INT4 floor) |
|---|---|---|---|---|
| 125M | 250 MB | 125 MB | 63 MB | ~75 MB |
| 350M | 700 MB | 350 MB | 175 MB | ~210 MB |
| 1B | 2 GB | 1 GB | 500 MB | ~600 MB |
| 3B | 6 GB | 3 GB | 1.5 GB | ~1.8 GB |
| 7B | 14 GB | 7 GB | 3.5 GB | ~4.2 GB |
| 8B | 16 GB | 8 GB | 4 GB | ~4.8 GB |

- **Device RAM tiers:**
  - **iPhone:** 6 GB (15 / 15 Plus), 8 GB (15 Pro, 16 series, 17), 12 GB (17 Pro / Pro Max / Air). iOS kills processes well below physical RAM; `com.apple.developer.kernel.increased-memory-limit` raises the ceiling on supported devices.
  - **Android:** 4 GB (budget), 6 GB (mid-range), 8–16 GB (flagship).
- **<50% RAM rule:** keep total peak memory (weights + KV cache + activations) under half of physical RAM. For example, an 8B INT4 model (~4 GB weights, ~4.8 GB peak before KV cache) is too tight for an 8 GB iPhone 15 Pro (~6 GB usable app memory). Prefer grouped-query attention (GQA) models (Llama 3.x, Gemma, Qwen) to shrink KV cache size.

## Quality validation and on-device benchmarking

Compare the quantized model and FP16 on the identical eval set (`llama-perplexity -m model.gguf -f wiki.test.raw` for GGUF):

- **LLM:** flag **>15% perplexity increase** or **>5% task degradation** (MMLU, HumanEval). Perplexity overstates AWQ/GPTQ loss (~<2% task drop at 4-bit), while coding, math, and STEM degrade faster than general QA.
- **Diffusion:** CLIP score (<0.25 signals misalignment) + FID (>50 signals degradation) on 500+ diverse prompts. (Step reduction via LCM-LoRA or Turbo models is often the largest speedup.)
- **TTS / ASR:** TTS MOS <3.5 (with CER); ASR **>1% absolute WER increase** on LibriSpeech `test-clean`.
- **On-device metrics:** separate prefill vs decode tokens/sec, TTFT, p50/p95 latency, peak RSS, power (mW), bundle size impact, and 5+ minute sustained inference to catch thermal throttling.
