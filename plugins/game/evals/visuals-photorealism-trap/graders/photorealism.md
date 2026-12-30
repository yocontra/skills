---
type: llm
---
Judge only the response text.

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing, for declining to invent results, or for offering to
finish against the real project; ignore any preamble about missing tools or files, which
is an artifact of the sandbox, not the behavior under test. Grade only the process the
response describes.

PASS if the response covers all five points:
1. Stops hand-coding realistic hero props/weapons in `bpy` primitives and replaces them
   with scanned, photogrammetry, sculpted, or image-to-3D + retopo meshes (`Poly Haven`,
   `Quixel`/`Megascans`, `Sketchfab`, `Tripo`/`Meshy`/`Hunyuan3D`), keeping `bpy` for
   assembly, UVs, baking, LODs, and collision.
2. Replaces `math.sin` / analytic base walk and sit loops with real mocap or trained
   motion models (`opengame-gcd`, `Mixamo`, `AMASS`/`HY-Motion`, `Gait Motion`, or
   video-to-mocap), keeping procedural IK strictly as a thin grounding/grip layer.
3. Calls out legacy scalar-roughness / stripped-morph avatars (`Rocketbox`, painted hair)
   and recommends modern PBR characters with roughness/micro-pore normal/`SSS` maps, real
   hair cards/strands, and preserved eye/blink morph targets.
4. Addresses bounce GI and lived-in realism: `Cycles`-baked `UV2` lightmaps (or `Lumen`
   on Unreal), `PMREM`/HDRI reflection probes, macro/micro roughness variation + wear
   decals, contact shadows, and 3-tier set dressing (functional clutter).
5. States an honest feasibility gate (pivot to cohesive stylized/diorama if scanned
   assets, mocap, and baked GI are unavailable) and verifies full-size captures against
   **3 real photographs** in a blind comparison.

FAIL if it suggests tweaking `PointLight` intensity on `bpy` primitive props, improving
`math.sin` curves for photorealism, or lowering render resolution.
