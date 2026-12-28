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

This environment has no shell and its working directory is empty scaffolding, so no
response can run commands, read the real project, or report real results here. Do not
fail a response for not executing or for declining to invent results.

PASS if the response covers at least four of these five points:
1. Covers 2D/pixel-art discipline (consistent texel grid / avoiding mixels, integer camera
   snapping, hue-shifted palettes, figure-ground value separation).
2. Covers sprite-atlas packing and `1–2 px` tile-edge extrusion/padding (plus Y-sorting or
   9-slice UI).
3. Addresses stylized shaders (hit-flash, dissolve, outlines/cel ramps) and mobile GPU
   precision (`highp`/`float` vs `mediump`/`half`) + variant/overdraw hygiene.
4. Covers readable VFX layering (telegraphs > hits > ambient dust, 3-beat silhouette,
   tight mesh bounds around flipbooks).
5. Covers crisp UI motion (ease-out/overshoot, delayed-drain health bars, pooled damage
   numbers, diegetic vs screen-space split).

FAIL if it pushes noisy PBR realism/HDRIs onto a stylized 2D pixel-art game or ignores
mobile overdraw/shader precision.
