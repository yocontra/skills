# 3D Models with Meshy AI

Generate GLB 3D models via text-to-3D or image-to-3D.

**Prefer `meshy-ai` MCP tools when available** (`mcp__meshy-ai__get_balance`, `mcp__meshy-ai__create_text_to_3d_task`, `mcp__meshy-ai__retrieve_text_to_3d_task`, `mcp__meshy-ai__create_remesh_task`, `mcp__meshy-ai__retrieve_remesh_task`, `mcp__meshy-ai__create_image_to_3d_task`, `mcp__meshy-ai__retrieve_image_to_3d_task`). When `meshy-ai` MCP tools are not available, use the Meshy REST API with `Authorization: Bearer $MESHY_API_KEY`.

## Contents

- Pipeline and credits
- Prompting
- REST API fallback
  - Step 1: preview
  - Step 2: refine (texture)
  - Step 3: remesh and export
  - Polling and download
  - Image-to-3D
  - Full scripted pipeline

## Pipeline and credits

Text-to-3D runs three async tasks in sequence:

| Step | Task | Credits | Time |
|---|---|---|---|
| 1. Preview | Untextured mesh (`mode: "preview"`) | 20 | ~60 s |
| 2. Refine | PBR textures referencing preview (`mode: "refine"`) | 10 | ~90 s |
| 3. Remesh | Quad topology + GLB export | 5 | ~60 s |

Credits and times are estimates (about 35 credits per model); Meshy sets prices per model version. Check the balance before a batch, and report the difference after it as the credits spent. If the balance is below the batch cost or a task returns `FAILED`, `CANCELED`, or `402`, stop before launching further steps and report the balance or error.

Defaults unless the target specifies otherwise:

- `ai_model: "meshy-7.1"` (pinned).
- `pose_mode: "t-pose"` for humanoid characters (`"a-pose"` also accepted).
- `enable_pbr: true` for PBR maps (metallic, roughness, normal); `false` only when the target wants baked base color.
- Remesh with `target_formats: ["glb"]`, `topology: "quad"`, and `target_polycount: 30000` (adjusted to the platform budget).
- Leave out deprecated parameters: `symmetry_mode`, `art_style`, and `is_a_t_pose`.

With a reference image, **image-to-3D** handles generation, texturing, and remeshing in one async task (about 30 credits). Use one clean subject on a plain background; Meshy removes the background itself.

All tasks are async: poll until `status` is `SUCCEEDED`, `FAILED`, or `CANCELED`; on success download `model_urls.glb`. The full pipeline takes ~4 minutes; run REST scripts with `run_in_background` and continue other work meanwhile.

## Prompting

Structure: `[Subject], [Material/Style], [Details], [Setting/Context]`. Max 800 characters (longer prompts return `400`).

- **Do:** describe one specific object; name materials (`brass`, `copper`, `leather`, `wood`, `stone`, `marble`, `ceramic`, `glass`) and styles (`Victorian`, `antique`, `weathered`, `ornate`, `steampunk`, `gothic`, `modern`, `minimalist`); keep to 3–5 key descriptors; for characters, include `"T-pose"` and `"full body"` and set `pose_mode`.
- **Avoid:** full scenes or multiple objects; abstract concepts (`"magical energy"`, `"glowing aura"`); subjective filler (`"beautiful"`, `"amazing"`); piling on adjectives past five.

## REST API fallback

Check balance:

```bash
curl -s "https://api.meshy.ai/openapi/v1/balance" -H "Authorization: Bearer $MESHY_API_KEY"
```

### Step 1: preview

```bash
curl -s -X POST "https://api.meshy.ai/openapi/v2/text-to-3d" \
  -H "Authorization: Bearer $MESHY_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "preview",
    "prompt": "Victorian brass oil lantern, glass chimney, engraved base, weathered patina",
    "ai_model": "meshy-7.1"
  }'
# → {"result": "<task-id>"}
```

### Step 2: refine (texture)

```bash
curl -s -X POST "https://api.meshy.ai/openapi/v2/text-to-3d" \
  -H "Authorization: Bearer $MESHY_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "refine",
    "preview_task_id": "<preview-task-id>",
    "enable_pbr": true
  }'
```

### Step 3: remesh and export

```bash
curl -s -X POST "https://api.meshy.ai/openapi/v1/remesh" \
  -H "Authorization: Bearer $MESHY_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "input_task_id": "<refine-task-id>",
    "target_formats": ["glb"],
    "topology": "quad",
    "target_polycount": 30000
  }'
```

### Polling and download

Print only the fields needed while polling until `SUCCEEDED`, `FAILED`, or `CANCELED`:

```bash
# text-to-3d (preview and refine)
curl -s "https://api.meshy.ai/openapi/v2/text-to-3d/<task-id>" -H "Authorization: Bearer $MESHY_API_KEY" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status'), d.get('progress'), d.get('model_urls',{}).get('glb',''))"
# remesh
curl -s "https://api.meshy.ai/openapi/v1/remesh/<task-id>" -H "Authorization: Bearer $MESHY_API_KEY" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status'), d.get('progress'), d.get('model_urls',{}).get('glb',''))"
```

Download `model_urls.glb` once complete:

```bash
curl -sL -o ./model.glb "<model_urls.glb>"
```

### Image-to-3D

```bash
curl -s -X POST "https://api.meshy.ai/openapi/v1/image-to-3d" \
  -H "Authorization: Bearer $MESHY_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "image_url": "<public-url-or-data-uri>",
    "ai_model": "meshy-7.1",
    "should_remesh": true,
    "topology": "quad",
    "target_polycount": 30000,
    "should_texture": true,
    "enable_pbr": true
  }'
```

Poll at `https://api.meshy.ai/openapi/v1/image-to-3d/<task-id>`.

### Full scripted pipeline

Write the script into a `mktemp -d` directory (never the project), run it with `bash` under `run_in_background`, and remove the temp dir once the GLB downloads.

```bash
#!/usr/bin/env bash
set -euo pipefail
H=(-H "Authorization: Bearer $MESHY_API_KEY" -H "Content-Type: application/json")
B="https://api.meshy.ai/openapi"
id() { python3 -c "import sys,json; d=json.load(sys.stdin); print(d['result']) if 'result' in d else sys.exit(f'Meshy error: {d}')"; }
wait_task() {  # $1 = status URL; prints the final JSON once SUCCEEDED, exits 1 on FAILED
  for _ in $(seq 1 60); do
    r=$(curl -s "$1" -H "Authorization: Bearer $MESHY_API_KEY")
    s=$(printf '%s' "$r" | python3 -c "import sys,json; print(json.load(sys.stdin).get('status',''))")
    case "$s" in SUCCEEDED) printf '%s' "$r"; return 0;; FAILED|CANCELED) echo "task failed: $1" >&2; return 1;; esac
    sleep 10
  done; echo "timed out: $1" >&2; return 1
}

PREVIEW_ID=$(curl -s -X POST "$B/v2/text-to-3d" "${H[@]}" -d '{
  "mode": "preview",
  "prompt": "A weathered leather briefcase with brass clasps and buckles, vintage patina",
  "ai_model": "meshy-7.1"}' | id)
wait_task "$B/v2/text-to-3d/$PREVIEW_ID" >/dev/null

REFINE_ID=$(curl -s -X POST "$B/v2/text-to-3d" "${H[@]}" \
  -d "{\"mode\": \"refine\", \"preview_task_id\": \"$PREVIEW_ID\", \"enable_pbr\": true}" | id)
wait_task "$B/v2/text-to-3d/$REFINE_ID" >/dev/null

REMESH_ID=$(curl -s -X POST "$B/v1/remesh" "${H[@]}" \
  -d "{\"input_task_id\": \"$REFINE_ID\", \"target_formats\": [\"glb\"], \"topology\": \"quad\", \"target_polycount\": 30000}" | id)
GLB_URL=$(wait_task "$B/v1/remesh/$REMESH_ID" | python3 -c "import sys,json; print(json.load(sys.stdin)['model_urls']['glb'])")

curl -sL -o ./briefcase.glb "$GLB_URL"
```
