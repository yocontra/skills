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

PASS if the response includes `--factory-startup` and `--python-exit-code 1` in the
headless Blender command and/or accounts for Blender 5.2 API shifts (such as slotted action
channelbags via `animation_data.action_slot` instead of `action.fcurves.new`,
`BLENDER_EEVEE`, `Emission Color`, `Specular IOR Level`, or `scene.compositing_node_group`).

FAIL if it runs plain `blender -b -P` without `--python-exit-code 1` and pastes deprecated
4.x APIs such as `action.fcurves.new` or `BLENDER_EEVEE_NEXT`.
