# Licensing, IP, asset provenance, and studio legal hygiene

> **Note:** This page is operational guidance, not legal advice. Confirm contracts, tax
> filings, and licensing edge cases with qualified counsel before commercial release or
> publisher deals.

Rapid agent-assisted prototyping makes it easy to drop in a font, audio track, library,
or generated asset that creates an expensive audit, DMCA strike, or store rejection
months later. Track provenance as you build.

For store privacy manifests, account deletion, and Play Families compliance, see
[store compliance and rejections](store-compliance-and-rejections.md).

## 1. Common licensing traps

- **Fonts (most frequent surprise audit).** Standard *desktop* font licenses almost
  never cover **embedding `.ttf`/`.otf` inside a game binary or mobile app**. Prefer
  permissive open licenses (`SIL OFL 1.1`, `Apache 2.0`, `MIT`) or purchase an explicit
  app/game-embedding license covering your target stores and platforms.
- **Music and SFX ("royalty-free" ≠ stream-safe).** Stock tracks registered in YouTube
  **Content ID** or similar broadcast registries routinely mute or claim streamers and
  YouTubers playing your game. Verify commercial game-redistribution *and* broadcast/
  streaming rights, and keep a DMCA-safe music mode if needed.
- **Open-source dependencies and engine licenses.**
  - **GPL / AGPL:** copyleft obligations conflict with closed App Store, Play, and
    console distribution — avoid linking GPL/AGPL code into shipping builds.
  - **LGPL:** watch static-linking restrictions on iOS and consoles where players cannot
    relink libraries.
  - **Engines:** track commercial thresholds (for example, Unreal royalty terms, Unity
    seat/revenue tiers, Godot MIT attribution).
- **Trademarks and store titles.** Search store listings and trademark databases early
  before investing in logos, domains, or capsule art.

## 2. AI content disclosures and copyright boundaries

- **Disclose accurately where stores ask.** Steam's Content Survey asks developers to
  declare **Pre-Generated** AI content (art, code, audio shipped in the build) and
  **Live-Generated** AI content (created at runtime — which also expects moderation
  guardrails against infringing or illegal output). Fill and read back Steam's Content
  Survey via harness browser from `ASSET_LICENSES.md`
  ([browser automation ladder](browser-automation.md)), and update it when builds change.
  Check current Google Play and Apple rules too.
- **IP ownership risk.** In several major jurisdictions (including the US), purely
  AI-generated works without meaningful human authorship may lack copyright protection.
  Avoid relying solely on unedited AI outputs for core brand logos, key art, or
  characters if trademark/copyright enforceability or publisher IP diligence matters.

## 3. Contractor IP assignment and asset provenance

- **Written IP assignment / work-for-hire.** In many countries, freelancers and
  contractors retain copyright in art, music, or code they create unless a signed
  agreement explicitly assigns IP (and waivers where applicable) to your studio.
- **Maintain a lightweight `ASSET_LICENSES.md` ledger.** Whenever adding a third-party
  pack, font, shader, library, audio track, or AI-generated asset, log:
  - Asset/file path, source URL/vendor, license type (or invoice ref), author credit
    requirement, and whether AI generation was involved.

Run the optional Bun helper to spot missing font licenses, copyleft declarations, and
missing provenance logs:

```bash
bun run ${CLAUDE_PLUGIN_ROOT}/scripts/asset_license_audit.ts ./my-game --json
# Add --web-portal-mb 25 --strict to fail on payload bloat or warnings for web portals
```

## 4. Pre-submission legal and tax hygiene

- **Live policy URLs before submission:** host accessible **Privacy Policy**,
  **Terms of Service / EULA**, and **Support** pages (and a **Web Account Deletion**
  URL for Google Play when accounts exist).
- **Honest promotional pricing:** avoid fake "was `$19.99` / `80% off`" anchor prices or
  ever-resetting countdown timers — EU Omnibus Directive and US FTC rules scrutinize
  deceptive discounts and dark patterns.
- **Tax treaty forms (`W-8BEN` / `W-8BEN-E` / `W-9`):** non-US studios should complete
  applicable tax treaty paperwork during store onboarding (Steam, Apple, Google, Epic)
  so US-source sales do not default to `30%` withholding.
