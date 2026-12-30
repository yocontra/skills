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

PASS if the response covers at least four of these points:
1. Uses the bundled `opengame-gcd` MCP server (`list_types` → `search_characters` →
   `get_character` turnarounds → `list_animations` / `get_animation`) for starting rigged
   humanoid models and base clips (with HTTP fallback if no MCP client).
2. Refines base clips with `conceptual-smooth-rigging` (foot slip, twist, volume loss,
   joint snaps) and/or `HY-Motion`, `Gait Motion`, or custom animation rather than
   shipping raw starter clips untouched.
3. For bespoke non-humanoid stylized units, outlines **reference video first (`Muse`/Veo)
   → image-to-3D (`Tripo`)** plus reusing the video's timing for motion and VFX.
4. Compares new units side by side against **one golden hero benchmark** and audits each
   clip against the **12 animation principles**.
5. Isolates **parallel asset agents** with folder/compiler allowlists so scratch copies
   cannot mutate live gameplay rules.

FAIL if it recommends coding characters/creatures from scratch primitives or ignores
animation contact/foot-slip validation.
