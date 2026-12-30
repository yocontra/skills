# Web game portals and embedded social platforms

Browser games and web-wrapped engines (`three.js`, PlayCanvas, Babylon.js, Godot/Unity
web exports) can reach massive zero-install audiences on web portals and social apps —
with different payload budgets, SDK rules, and monetization models than mobile app
stores. Treat these as starting guidance and confirm current portal partner docs before
integrating.

For Steam/console publishing, see [Steam and Xbox](steam-and-xbox.md). For mobile app
stores, see [phones and TV](phones-and-tv.md).

## 1. Pick the platform that fits the game

| Platform | Best fit | Typical model |
|---|---|---|
| **Poki / CrazyGames** | Instant-play arcade, puzzle, .io, compact 3D/2D hits | Portal ad rev-share, curated QA, optional exclusivity |
| **YouTube Playables** | Lightweight portrait/responsive casual games | Google-curated distribution & ad/monetization terms |
| **Discord Activities** | Social party, co-op, trivia, voice-channel multiplayer | Embedded App SDK, Discord native IAP, friend invites |
| **Telegram Mini Apps / Instant Games** | Ultra-light social/casual mobile-web loops | Platform payments / rewarded ads, viral chat shares |
| **itch.io** | Prototypes, game jams, niche indies, PC+web demos | Pay-what-you-want or fixed price, charity bundles, dev logs |

## 2. Browser portal constraints and SDK contracts

Web portals optimize ruthlessly for **first-click bounce**:

- **Initial payload budget (`< 10–25 MB`):** far tighter than mobile's `800 MB` bar.
  Stream or lazy-load levels, music, high-res textures, and extra biomes after the
  player enters gameplay; prefer compressed meshes (`meshopt`/Draco), `KTX2`/`WebP`
  textures, and `Opus`/`OGG` audio. Target fast time-to-playable on mid-tier laptops
  and phones. Check size and licenses together with:
  `bun run ${CLAUDE_PLUGIN_ROOT}/scripts/asset_license_audit.ts ./dist --web-portal-mb 25 --strict --json`.
- **Common SDK lifecycle hooks:** portals such as Poki and CrazyGames expect clean
  calls around play and ad states (exact names differ per SDK):
  - Loading finished (`gameLoadingFinished` / ready signal).
  - Active play boundaries (`gameplayStart` / `gameplayStop`) so portal analytics and
    ad pacing stay accurate.
  - Ad breaks (`commercialBreak` / `rewardedBreak`) — **pause simulation, mute Web
    Audio, and swallow input** until the break resolves, and recover cleanly on ad blockers
    or failed fills.
- **Strip external link-outs:** curated portals routinely reject builds with external
  store links, unapproved analytics, social redirects, or competing ad tags. Keep a
  clean build flag (`PORTAL_BUILD=true`) that hides external links and swaps in the
  portal's SDK adapter.
- **Input and viewport polish:** support mouse, keyboard, and touch cleanly; prevent
  arrow/spacebar page scrolling inside iframes; avoid unprompted fullscreen traps; and
  respect `AudioContext` unlock on first user gesture.

## 3. Embedded social apps (Discord Activities)

- Use the platform's **Embedded App SDK** for authentication, voice-channel participant
  lists, and activity-instance room IDs (pairing cleanly with lightweight room backends
  like Cloudflare Durable Objects — see [multiplayer](../../create/references/multiplayer.md)).
- Design for **zero-install drop-in play** inside a small side-by-side or mobile pane
  as well as full window view; test CSP/proxy URL rewriting for every asset and API call.
- Support native platform IAP flows when selling cosmetics or passes inside the app.

## 4. itch.io workflow

- Build discovery through clean GIF-led dev logs, game jams, and clear browser playability
  right on the page (avoid forcing downloads for a short test).
- Upload automatically via **Butler CLI** (`butler push ./dist user/game:html5`).
- Configure pay-what-you-want or fixed pricing and Steam-key linking on itch.io via
  harness browser ([browser automation ladder](browser-automation.md)), and bundle with
  peers or charity drives.

## 5. Exclusivity and monetization trade-offs

- **Check exclusivity clauses carefully** before signing portal publishing deals — some
  deals ask for web-wide exclusivity or first-refusal windows that affect your own site,
  itch.io, or Steam demos.
- **Ad-funded web vs direct payments:** portal video/rewarded ads fit fast broad loops;
  Stripe/Paddle/itch/Discord IAP fits deeper repeatable or social games where fans buy
  expansions or cosmetics.
