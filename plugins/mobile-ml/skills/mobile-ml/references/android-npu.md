# Android NPU, GPU, and CPU acceleration

## NPU landscape

| Chipset | NPU | Primary framework | Best quantization | Devices |
|---|---|---|---|---|
| Snapdragon 8 Gen 2 (`SM8550`) | Hexagon (HTP) | ExecuTorch + QNN | INT8 / INT4 | Galaxy S23, 2023 flagships |
| Snapdragon 8 Gen 3 (`SM8650`) | Hexagon (HTP) | ExecuTorch + QNN | INT8 / INT4 | Galaxy S24 Ultra, OnePlus 12 |
| Snapdragon 8 Elite (`SM8750`) | Hexagon (HTP) | ExecuTorch + QNN | INT8 / INT4 | Galaxy S25, 2025 flagships |
| Snapdragon 8 Elite Gen 5 (`SM8850`) | Hexagon (HTP) | ExecuTorch + QNN | INT8 / INT4 | Late-2025/2026 flagships |
| Snapdragon 7+ Gen 3 (`SM7675`) | Hexagon (HTP) | ExecuTorch + QNN | INT8 | Mid-range 2024–2025 |
| Dimensity 9300/9400/9500 (`mt6989`/`mt6991`/`mt6993`) | NeuroPilot (APU) | ExecuTorch + MediaTek | INT4–INT16 (`A16W4`) | Vivo X200, OPPO Find |
| Exynos 2500 (`e9955`) / 2600 (`e9965`) | Samsung NPU | ExecuTorch + Samsung (Exynos AI LiteCore) | INT8 / INT16 | Samsung Exynos flagships (not Exynos 2400) |
| Tensor G4 / G5 | Google TPU | LiteRT / Gemini Nano | INT8 | Pixel 9 / Pixel 10 |
| Any (CPU fallback) | XNNPACK | ExecuTorch | INT8 / INT4 | All Android devices |

NNAPI is deprecated; delegate directly through ExecuTorch backends or LiteRT. Because NPU backends target flagships and most users hit CPU, ship an XNNPACK CPU fallback with every deployment (default: bundle XNNPACK `.pte`, add QNN `.pte` if binary size permits, and download other SoC variants on demand).

## ExecuTorch (`.pte`)

Delegation is baked into the `.pte` at export time (one `.pte` per backend), and each backend requires its own quantizer rather than generic quantization. Match the Android `org.pytorch:executorch-android` AAR version (verify latest release; `qnn` and `vulkan` flavors ship as separate AAR packages) to the `executorch` pip package used at export.

### XNNPACK (CPU fallback, all devices)

- **FP32 / basic:** `export(model.eval(), sample_inputs)` -> `to_edge_transform_and_lower(exported, partitioner=[XnnpackPartitioner()], compile_config=EdgeCompileConfig(_check_ir_validity=False))` -> `edge.to_executorch().write_to_file(f)`.
- **INT8 symmetric PT2E:** `XNNPACKQuantizer()` + `get_symmetric_quantization_config(is_per_channel=True, is_dynamic=False)` -> `prepare_pt2e` -> calibrate -> `convert_pt2e` -> `export` -> `to_edge_transform_and_lower` with `XnnpackPartitioner()`.
- **INT4 groupwise for LLMs (`torchao`):** use `Int8DynamicActivationIntxWeightConfig(weight_dtype=torch.int4, weight_granularity=PerGroup(32))` with `quantize_`, then export with `XnnpackPartitioner()`. Do not use `Int4WeightOnlyConfig`, which targets CUDA kernels and does not lower to XNNPACK. Start with `group_size=32` (64 smaller, 128 most compact).

### Qualcomm QNN (Hexagon HTP)

Requires the QNN SDK on the build machine, INT8 QDQ quantization from `QnnQuantizer` (HTP does not run FP32), and compile-time SoC binding:

```python
from torch.export import export
from torchao.quantization.pt2e.quantize_pt2e import convert_pt2e, prepare_pt2e
from executorch.backends.qualcomm.utils.utils import (
    generate_qnn_executorch_compiler_spec, generate_htp_compiler_spec,
    QcomChipset, to_edge_transform_and_lower_to_qnn,
)
from executorch.backends.qualcomm.quantizer.quantizer import QnnQuantizer

quantizer = QnnQuantizer()
prepared = prepare_pt2e(export(model.eval(), sample_inputs, strict=True).module(), quantizer)
for batch in calibration_dataloader:
    prepared(*batch)
quantized = convert_pt2e(prepared)

backend_options = generate_htp_compiler_spec(use_fp16=False)
compile_spec = generate_qnn_executorch_compiler_spec(
    soc_model=QcomChipset.SM8650, backend_options=backend_options,
)
delegated = to_edge_transform_and_lower_to_qnn(quantized, sample_inputs, compile_spec)
with open("model_qnn.pte", "wb") as f:
    delegated.to_executorch().write_to_file(f)
```

- **SoC binding rule:** a `.pte` compiled for `SM8650` will not run on `SM8550` (`adb shell getprop ro.soc.model`; full enum in `backends/qualcomm/serialization/qc_schema.py`). Compile one `.pte` per target SoC, pass a list of SoCs + backend options to emit a flexible context binary for that exact list, and fall back to XNNPACK elsewhere.

### MediaTek NeuroPilot & Samsung Exynos

- **MediaTek NeuroPilot (Dimensity 9300/9400/9500 -> `mt6989`/`mt6991`/`mt6993`):** requires a **Linux x86-64 host** with NeuroPilot Express SDK wheels (does not install/compile on macOS). Quantize with `NeuropilotQuantizer()` (`quantizer.setup_precision(Precision.A16W4)`, options `A16W16`/`A16W8`/`A16W4`/`A8W8`/`A8W4`) via PT2E, then lower with `NeuropilotPartitioner([CompileSpec("platform-config", b"mt6991")])`. Ship `libneuron_backend.so`, `libneuronusdk_adapter.mtk.so`, and `libneuron_buffer_allocator.so` on device.
- **Samsung Exynos:** covers Exynos 2500 (`e9955`) and 2600 (`e9965`) only (Exynos 2400 falls back to XNNPACK). Requires a **Linux x86-64 host** with Samsung's Exynos AI LiteCore SDK (`EXYNOS_AI_LITECORE_ROOT`). Many global Samsung flagships use Snapdragon; prioritize QNN first, Exynos second.

### Android runtime integration

Load with `Module.load(modelPath)`, wrap inputs with `Tensor.fromBlob(data, shape)` / `EValue.from(input)`, and implement `AutoCloseable` (`use {}` / `try-finally`) to prevent JNI native memory leaks. Select the first available backend (`QnnBackend` -> `NeuroPilotBackend` -> `GpuBackend` -> `XnnpackBackend`).

## Other runtimes

- **LiteRT (TFLite successor):** export PyTorch models via `litert-torch` (`import litert_torch; litert_torch.convert(model, sample_inputs).export("model.tflite")`; replaces `ai-edge-torch`).
  - **LiteRT 2.x (`CompiledModel`):** `CompiledModel.create(modelPath, CompiledModel.Options(Accelerator.GPU))`, falling back to `Accelerator.CPU` on failure. In LiteRT 2.x, the legacy `Interpreter` API is CPU-only; `Interpreter` + `GpuDelegate` requires LiteRT 1.x artifacts.
  - **Play Services (`TfLiteRuntime.FROM_SYSTEM_ONLY`):** shrinks APK size, but fails on Huawei, Amazon Fire, and sideloaded devices without Google Play Services; bundle standalone `com.google.ai.edge.litert:litert` (check Maven Central for current version) for broad reach.
- **LiteRT-LM (replaces deprecated `com.google.mediapipe:tasks-genai`):** loads `.litertlm` models (`com.google.ai.edge.litertlm:litertlm-android`, verify latest version) via `Engine(EngineConfig(modelPath = modelPath, backend = Backend.GPU()))`, `engine.initialize()`, and `engine.createConversation().use { ... }`. Best for Gemma-class LLMs with minimal integration; use ExecuTorch for custom architectures/quantization or per-SoC QNN tuning.
- **ONNX Runtime Mobile:** `com.microsoft.onnxruntime:onnxruntime-android` (or `onnxruntime-android-qnn` for Snapdragon NPU). For QNN EP in Python, pass `providers=["QNNExecutionProvider"]` with `provider_options=[{"backend_type": "htp", "htp_performance_mode": "burst", "soc_model": "57"}]` — `soc_model` takes the numeric QNN ID (`"57"` for SM8650), not the chipset string. Enable context binary caching (`ep.context_enable="1"`, `ep.context_embed_mode="1"`) to write `model_ctx.onnx` and skip on-device graph compilation.
- **Gemini Nano (ML Kit GenAI):** runs via AICore (`com.google.mlkit:genai-prompt`, beta — verify latest artifact). Always gate on `Generation.getClient().checkStatus()` (`AVAILABLE`, `DOWNLOADABLE`, `DOWNLOADING`, `UNAVAILABLE` -> fall back to bundled model). Constraints: ~4,000-token input limit (`countTokens`), API 26+, AICore installed, locked bootloader, no fine-tuning, limited flagship device allowlist.

## Profiling and device test matrix

Test across all fallback paths: **Flagship** (Snapdragon 8 Gen 3/8 Elite QNN), **Mid-range** (Snapdragon 7 Gen 2/3 or Dimensity 7000 GPU/CPU), **Budget** (Snapdragon 6xx / Helio CPU-only), and **Pixel** (Tensor G3/G4/G5 LiteRT).

- **ExecuTorch built-in:** pass `generate_etrecord=True` to `to_edge_transform_and_lower`, save `et_program.get_etrecord().save("model.etrecord")`, collect `.etdump` with `ETDumpGen`, and inspect per-op/delegate timing with `Inspector(etdump_path="model.etdump", etrecord="model.etrecord").print_data_tabular()`.
- **System profilers:** Snapdragon Profiler (target >80% HTP utilization, thermals, bandwidth), Android GPU Inspector, and bounded Perfetto trace (`adb shell perfetto -o /data/misc/perfetto-traces/trace.perfetto-trace -t 10s sched freq idle am wm gfx view binder_driver hal dalvik camera input res`).
- **Metrics & `dumpsys`:** scope `adb shell dumpsys thermalservice`, `dumpsys meminfo <package>` (peak RSS <50% RAM), and `dumpsys batterystats <package>` with `grep` / `head` rather than dumping full logs. Run 5+ minutes of continuous inference to expose thermal throttling.
