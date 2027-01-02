# Tools worth knowing

Check what the project and this session already have before you install anything. Start
with only the 2–3 tools the game needs (for example, a renderer, physics, and an editor
bridge) instead of installing the whole table. Prefer composing mature open-source
libraries over hand-rolling physics, camera damping, procedural layout, or touch
joysticks from scratch, and check each license before commercial release (avoid
non-commercial or Prosperity-licensed shader packs unless licensed). Every entry below is
an example option, not a mandate — prefer the project's existing stack or newer, better
tools when they fit the job. Read the current README for setup.

**Compose, do not rewrite.** Agents burn budget re-implementing solved problems (infinite
terrain, trees, physics, touch sticks) and ship bugs such as walking through walls or
clipping geometry. Name the mature library for each job in the brief, then make the agent
launch the build, drive it in a browser, screenshot it, and test collision, control feel,
and frame rate before it calls the work done. Check every library and asset license before
a commercial release.

| Need | Tool | Good to know |
|---|---|---|
| Browser 3D worlds and web games | [three.js](https://github.com/mrdoob/three.js) | 60 fps WebGL/WebGPU scenes in JavaScript |
| Lightweight 2D web arcade engine | [LittleJS](https://github.com/KilledByAPixel/LittleJS) | MIT WebGL/Canvas engine with physics, particles, and pixel-art helpers |
| Smooth camera control for `three.js` | [camera-controls](https://github.com/yomotsu/camera-controls) | MIT damped orbit, pan, zoom, and boundary clamping |
| 3D Gaussian Splatting for `three.js` | [Spark](https://github.com/sparkjsdev/spark) | MIT real-time Gaussian splat renderer for scanned environments |
| Mobile virtual touch joystick | [`nipplejs`](https://github.com/yoannmoinet/nipplejs) | MIT touch joystick for HTML5 and web-game controls |
| Constraint-based procedural maps | [WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse) | MIT tile and level generation algorithm reference |
| Single-file HTML game packaging | [vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile) | MIT Vite bundler for web portals and MRAID HTML5 playable ads |
| 3D scenes and HUDs in React | [React Three Fiber](https://github.com/pmndrs/react-three-fiber) and [Drei](https://github.com/pmndrs/drei) | Cameras, skyboxes, controls, and HUD helpers |
| WebGL/WebGPU 3D browser engines | [PlayCanvas](https://github.com/playcanvas/engine) and [Babylon.js](https://github.com/BabylonJS/Babylon.js) | Full PBR rendering and audio pipelines |
| Rust 2D/3D engine | [Bevy](https://github.com/bevyengine/bevy) | Data-driven ECS architecture |
| Drive the Godot editor | [godot-mcp](https://github.com/Coding-Solo/godot-mcp) | Projects, scenes, and node debugging from an agent |
| Fast 2D/3D physics | [Rapier](https://github.com/dimforge/rapier) and Erin `Catto`'s Box3D | Rust/WASM vehicles, ragdolls, deterministic collisions (or custom rigid-body/voxel solvers) |
| Large-scale 3D physics | [Jolt Physics](https://github.com/jrouwe/JoltPhysics) and [JoltPhysics.js](https://github.com/jrouwe/JoltPhysics.js) | MIT multi-threaded C++ rigid bodies, characters, and vehicles, with a WASM port for the web; an alternative to Rapier, so use one |
| Drive the Unity editor | [unity-mcp](https://github.com/CoplayDev/unity-mcp) | Scenes, assets, scripts, play mode |
| Unreal itself | [Unreal 5.9 low-spec fork](https://github.com/call-me-sensei-app/unreal-engine) | Recommended default for agent-driven Unreal and budget phones (stock Unreal works when console or binary plugins require it); see [the Unreal page](../skills/create/references/unreal.md) |
| Exact cross-platform engine | [Exact Android & TV guide](../skills/create/references/exact.md) | `Rust` + `wgpu` contract-driven web/mobile/TV engine with deterministic hosts, API 30+ Android config, `host.android.television`, ARM splits, and GLES 3.1 shader/fallback path |
| Drive the Unreal editor | [EngineWire](https://github.com/ChiR24/Unreal_mcp) | Levels, Blueprints, materials, effects |
| Drive Blender | [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender), or the `bpy` package with no window | Runs any Python in Blender, so work on a copy. `bpy` suits long builds you can rebuild from text |
| `GLB` / `glTF` optimization | [glTF Transform](https://gltf-transform.dev) | Prune, deduplicate materials, `Meshopt`/`Draco` geometry, and `KTX2`/`WebP` texture packaging |
| Desktop app for agent-built games | [genex-desktop](https://github.com/genex-games/genex-desktop) | Unreal, Unity, Godot, Roblox, three.js |
| Grown PBR materials | [Matsynth](https://github.com/xirtus/Matsynth) | Command line; makes normal texture sets, any size and seed, and fits presets to scans |
| Node-based materials | [Material Maker](https://github.com/RodZill4/material-maker) | Also paints on models |
| Scanned `4K`/`8K` `PBR` textures, `HDRI`s, nature models | [Poly Haven](https://polyhaven.com) | `100%` `CC0` textures, skies, props, and trees/foliage via `api.polyhaven.com` or `mcp-for-blender` |
| Additional `CC0` `PBR` textures | [ambientCG](https://ambientcg.com) | `2,000+` `CC0` `1K–8K` `PBR` material sets (bark, moss, terrain, stone) |
| Procedural 3D trees and foliage | [`ez-tree`](https://www.eztree.dev), [`Quaternius`](https://quaternius.com), and [Fab](https://www.fab.com) | Procedural `three.js`/`GLB` trees (`ez-tree`), `CC0` stylized packs (`Quaternius`), and AAA `Megascans` (Fab; check license) |
| Physically scaled manufactured props | [`NVIDIA SimReady`](https://huggingface.co/datasets/nvidia/simready-assets) | `3,285` `CC BY 4.0` USD industrial/manufactured props; verify license and units, treat USD as untrusted data, convert offline to `GLB` |
| Image to 3D | [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | Needs a 24 GB NVIDIA GPU |
| Text or image to 3D | [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) | Textured characters and props |
| Post-processing for `three.js` | [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Selective bloom, ambient occlusion, filmic tone mapping |
| Procedural terrain, oceans, and planets | [ProceduralTerrains](https://github.com/ZyFou/ProceduralTerrains) | `three.js` terrain, water, and planet generators; check the license before shipping |
| Reusable shader functions | [LYGIA](https://github.com/patriciogonzalezvivo/lygia) | Water, lighting, and material `GLSL`/`WGSL` building blocks; check the per-file license |
| Real-time fluid, smoke, and liquid | [WebGL Fluid Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation) | MIT GPU fluid solver to study or adapt for smoke and liquid effects |
| UI motion (cooldowns, health bars, menus) | [Anime.js](https://github.com/juliangarnier/anime) | MIT tweening and timeline library for interface animation |
| Tiny FPS codebase to learn from | [Q1K3](https://github.com/phoboslab/q1k3) | Complete small FPS in a few kilobytes; a compact reference for loops, physics, and rendering |
| GPU particles for `three.js` | [three.quarks](https://github.com/Alchemist0823/three.quarks) | Explosions, sparks, and trails |
| Stop-motion clay games in `three.js` | [`claymation`](https://github.com/fournarin/claymation) | MIT procedural `SDF` clay kit for `three.js` (`12 fps` stop-motion animation) for clay games, title loops, and promos |
| Web Audio synthesis | [Tone.js](https://github.com/Tonejs/Tone.js) | Code-generated soundtracks, engine audio, adaptive music |
| Browser playtest and capture | [Playwright](https://github.com/microsoft/playwright) | Headless web-game input and deterministic frame capture |
| Starting rigged 3D characters and base clips | [OpenGame Game Character Database](https://opengame.io/gcd) | Bundled here as the `opengame-gcd` MCP server (`2,375+` Mixamo-rigged `GLB`/`FBX` models + `168+` animations); refine imported rigs and motion with `conceptual-smooth-rigging` |
| Automatic rigging | [UniRig](https://github.com/VAST-AI-Research/UniRig) | Needs CUDA |
| Text to motion | [HY-Motion](https://github.com/Tencent-Hunyuan/HY-Motion-1.0) | About 24 GB of GPU memory; short clips work best |
| Rig repair, contact, and joint checks | [conceptual-smooth-rigging](https://github.com/gokayfem/conceptual-smooth-rigging) | Blender scripts that measure slip, twist, volume, and snaps |
| 2D skeletal animation | [rigby2d](https://github.com/jaisurya-dev-art/rigby2d) | Runtimes for most engines, with an MCP server |
| Game UI reference | [OpenGame Game UI Database](https://opengame.io/gui) | Bundled here as the `opengame-gui` MCP server |
| Music | [ACE-Step](https://github.com/ACE-Music/ACE-Step-1.5) | Runs locally, on a Mac too |
| Retro sound effects | [jsfxr](https://github.com/chr15m/jsfxr) and [ZzFX](https://github.com/KilledByAPixel/ZzFX) | MIT instant procedural JavaScript SFX synthesis |
| Voice | [Kokoro](https://github.com/hexgrad/kokoro) | Small and fast; on browser ONNX, prefer `webgpu` `fp32` or `wasm` `q8` fallback with clamped PCM and `4 ms` fade edges (`q8` on WebGPU can sound choppy) |
| Reels, trailer, and changelog cuts | [HyperFrames](https://github.com/heygen-com/hyperframes) and [Remotion](https://www.remotion.dev) | Code-driven HTML or React video composition for `9:16` Reels ads and variants |
| AI cinematic hook clips | Kling, Seedance, Veo 3.1 (via `/asset-gen:asset-gen` or fal.ai) | Start/end-frame anchored `4–15 s` cinema shots paired with real gameplay |
| Meta Reels upload and insights | [Meta Marketing API](https://developers.facebook.com/docs/marketing-apis) | Paused Reels test ad sets and Hook/Hold/IPM/spend insights |
| Store ASO and upload automation | [App Store Connect API](https://developer.apple.com/documentation/appstoreconnectapi) and [Fastlane](https://docs.fastlane.tools) | Scripted metadata, `PPO`, `CPP`, and localized screenshot uploads |
| Steam builds and beta branches | [SteamCMD](https://developer.valvesoftware.com/wiki/SteamCMD) | Scripted depot uploads via Steamworks VDF files |
| IAP, subscriptions, and SSV | [RevenueCat](https://www.revenuecat.com) | Cross-store entitlements, paywalls, and ad-reward webhooks |
| Mobile ads and consent | [AdMob and UMP](https://admob.google.com) | Rewarded/interstitial ads and regional consent forms |
| Product analytics and flags | [PostHog](https://posthog.com) | Retention cohorts, funnels, and feature flags |
| Mobile install attribution | [AppsFlyer](https://www.appsflyer.com) | Optional when running paid user acquisition |
| Cheap small-lobby multiplayer (`<= 32` players) | [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/) and [colyseus-cloudflare](https://github.com/yocontra/colyseus-cloudflare) | Zero-idle per-room or tile-based lobbies with optional Wasm physics; see [multiplayer](../skills/create/references/multiplayer.md) |
| Serverless P2P casual rooms | [`Trystero`](https://github.com/dmotz/trystero) | MIT WebRTC rooms for casual friend play (no anti-cheat; use Durable Objects for authoritative lobbies) |

For images, sound, video, or 3D models from a hosted service, use `/asset-gen:asset-gen`.

## Core craft, asset, and market references

| Need | Resource | Good to know |
|---|---|---|
| Vector game icons (`SVG`) | [`game-icons.net`](https://game-icons.net) | `4,000+` CC-BY icons for abilities, items, and `HUD` cues |
| Released-game UI screenshots | [Game UI Database](https://www.gameuidatabase.com) | Real shipped-game HUD and menu screenshots across genres (strong fallback alongside `opengame-gui`) |
| Open-license game fonts | [Google Fonts](https://fonts.google.com) | Open-license display and UI fonts ready to embed (verify digits and script glyphs on device) |
| Developer postmortems | [Game Developer](https://www.gamedeveloper.com) | Postmortems and engineering breakdowns from shipped studios |
| Agent-built game case study | [Making games with Grok 5](https://github.com/fatih/grok-5-gamedev) by `Fatih Arslan` | Text is [`CC BY 4.0`](https://creativecommons.org/licenses/by/4.0/) and some advice in this plugin is adapted from it; images are all rights reserved. Prompt templates and blind-vote results for light, combat, and animation. Its resolution governor breaks [the bar](bar.md) |
| Free `CC0` `2D`/`3D`/`UI`/`SFX` packs | [`Kenney`](https://kenney.nl) and [`KayKit`](https://kaylousberg.itch.io) | `100%` `CC0` starter kits for `2D`/`3D` props, `UI`, audio (`Kenney`), and stylized low-poly characters/worlds (`KayKit`) |
| Math, hex grids, pathfinding | [`redblobgames.com`](https://www.redblobgames.com) | Interactive guides for grids, noise, steering, and maps |
| Easing curves | [`easings.net`](https://easings.net) | Visual reference for animation and game-feel curves |
| `2D` tile-map editor | [`Tiled`](https://www.mapeditor.org) | Open-source map, object-layer, and tile-set editor |
| Pixel-art palettes and tools | [`lospec.com`](https://lospec.com) | Curated color palettes and pixel-art tutorials |
| Shaders and `GLSL` craft | [`Shadertoy`](https://www.shadertoy.com) and [`The Book of Shaders`](https://thebookofshaders.com) | Live shader community and step-by-step shader fundamentals |
| Game architecture patterns | [`Game Programming Patterns`](https://gameprogrammingpatterns.com) | Free online reference for decoupling, loops, pools, and state |
| Accessibility checklist | [`Game Accessibility Guidelines`](https://gameaccessibilityguidelines.com) | Practical tiered checklist across motor, vision, hearing, and cognition |
| Browser retro synth & free `SFX` | [`BeepBox`](https://www.beepbox.co) and [`Freesound`](https://freesound.org) | Instant browser synth music; large `SFX` archive (check per-clip license) |
| Talks and postmortems | [`GDC Vault` free](https://www.gdcvault.com/free) | Free conference talks, postmortems, and technical breakdowns |
| Indie trailer pipeline | [`Polden Workshop`](https://workshop.polden.gg/en/) | Three-stage trailer guide: research, story/script, `Textomatic`, and capture checklists |
| Steam market intelligence | [`SteamDB`](https://steamdb.info), [`Gamalytic`](https://gamalytic.com), and [`How To Market A Game`](https://howtomarketagame.com) | Player/price history, revenue estimates, and indie `GTM` playbooks |
