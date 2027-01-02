# Say it in the trade's words

Players and clients describe symptoms. A precise term points at one cause, and most terms
have a debug view that shows the thing alone. Name the term, look at that view, then wipe
between on and off to see what it adds. Use the terms you know; these are the ones that
come up most.

| They say | It is often | Look at |
|---|---|---|
| "floaty", "stickers on the ground" | contact shadows, ambient occlusion | the occlusion buffer alone |
| "flat", "no mood" | key-to-fill ratio, volumetric fog, value structure | a grayscale frame; the fog alone |
| "plastic", "like a toy" | one roughness everywhere, no bevels, no wear | the roughness and normal buffers |
| "cheap", the whole game | no image-based light, flat materials, no air or tone mapping | the lit view against albedo alone |
| "blocky" | silhouette, polygon mesh density, missing bevels | flat gray, then wireframe |
| "blurry up close" | texel density, mip bias, streaming | a checker texture; the mip view |
| "copy-paste" | instance variation, tiling, procedural noise, repeated silhouettes | gray buildings against the sky |
| "sparkles", "crawls" | specular aliasing, thin geometry, shadow shimmer | consecutive frames, not a still |
| "crunchy", "harsh", "tiring" | normal maps too strong, sharpening, noisy scans, local contrast | the normal map at half strength; the earliest build in the same view |
| "everything is in focus", "too much blur" | depth of field, focal length | the depth buffer |
| "stiff", "robotic" | skeletal rig, weight transfer, overlap, easing | the bones alone, at half speed |
| "skating" | foot slip, root motion | the foot against a mark on the ground |
| "cloth looks like cardboard" | cloth simulation, secondary motion | the simulated points, the colliders |
| "that should have hit" | hitboxes, hurtboxes, active frames, input buffer | the collision shapes over the frame |
| "no impact" | hit stop, anticipation, particles, sound sync | the frames either side of contact |
| "laggy" but the rate is fine | input latency, frame pacing | input-to-photon time, frame intervals |
| "colors look off" | color grading, tone mapping, color space | the frame before grading |
| "things pop in" | LOD transition, streaming, culling bounds | the LOD tint view |
| "I don't know where to go" | composition, signposting, contrast at the goal | a thumbnail-size frame |
| "boring" | no decision, no risk, no surprise | the gaps between player choices |
| "dead", "flat water" | Gerstner waves, planar reflections, Fresnel, depth absorption | the water normal and reflection buffers |
| "stiff", "frozen world" | GPU instancing, vertex animation (wind and foliage sway) | vertex displacement and instance count |
| "jerky", "rigid camera" | camera damping (exponential decay), look-ahead | camera target vs. rendered position |
