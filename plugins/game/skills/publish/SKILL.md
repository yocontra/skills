---
name: publish
description: Ship and market a game across App Store, Apple TV, Mac, Google Play, Google TV, Steam, Deck, Xbox, and web — ASO, store/ad copy, icons, splash/logos, screenshots, Reels ads, paid UA, launch. Use for store publishing, Reels ads, ASO, ad copy, store icons, or store rejections.
argument-hint: "[stores, or the rejection]"
effort: medium
---

$ARGUMENTS

# Publish a game

Uploading is the short part. Most of the calendar is waiting: identity checks, mandatory
periods, and reviews. Start every clock you can on day one, then build during the wait.

[The bar](../../shared/bar.md) holds the fixed outcomes (and store, legal, and platform
limits are external constraints). Everything else here is guidance and starting defaults —
adapt pipelines, budgets, and scripts to the game and use stronger methods when available.

### 1. Accounts, services, and legal

- [Service map and checklist](references/service-setup.md): cross-service dependencies, API/browser/owner-only gates, live read-back proof, end-to-end chain, and `service_check.ts`.
- [Browser automation ladder](references/browser-automation.md): API/CLI first, harness browser control for no-API consoles (Play, ASC, AdMob, Meta, AppsFlyer, Steamworks), and strict owner-only gates.
- [Legal and IP](references/legal-and-ip.md): font/music/OSS licenses, AI disclosures, provenance (`asset_license_audit.ts`), and tax hygiene.
- [Global distribution and regional rules](references/territories.md): worldwide availability, automatic store licensing gates, and regulated markets (China, Korea, Vietnam, EU, Germany, Japan).

### 2. Platform targets

- [Phones and TV](references/phones-and-tv.md): App Store, Apple TV, Mac, Google Play, Google TV.
- [Steam and Xbox](references/steam-and-xbox.md): PC, PlayStation, Switch, Epic, subscription catalogs, and consoles.
- [Steam GTM](references/steam-gtm.md): wishlists, tags, capsule CRO, demos, Next Fest, discounts, and bundles.
- [Web game portals](references/web-portals.md): Poki, CrazyGames, YouTube Playables, Discord Activities, itch.io, and `< 25 MB` initial loads.

### 3. Store page, ASO, and localization

- [ASO](references/aso.md): keyword research, Apple `30/30/100` & US cross-localization, locale-code map, Google Play metadata, experiments, and `aso_lint.ts`.
- [ASO copywriting](references/aso-copywriting.md): voice, Title/Subtitle/Promo/Description/Notes/IAP copy craft, pixel-truth captions, and Play/Apple compliance.
- [ASO assets and icons](references/aso-assets.md): logos, `wordmarks`, splash screens, `60×60 pt` icons (dark/tinted, adaptive/mono), captioned screenshots, headers, feature graphics, event art, and `aso_pack_check.ts`.
- [Game and store i18n](../create/references/i18n.md): typed `LocaleProfile` registry, split catalogs, incremental AI translation, and CI parity gates.

### 4. Release engineering and compliance

- [Release engineering](references/release-engineering.md): CI/CD, signing, iOS/Android/R8 pitfalls, OTA gates, crash symbols, and `release_preflight.ts`.
- [Store compliance and rejections](references/store-compliance-and-rejections.md): multi-game 4.3(a) differentiation, 4-SDK privacy matrix, account deletion, and rejection playbook.

### 5. Creative, community, and paid UA

- [Mobile game UA Reels ads](references/reels-ads.md): thesis-first UA archetypes, expressive voiceover (`tts_generate.ts`), motion compositing (`reels_compose.ts`), safe-zone QA (`reels_check.ts`), Blind UA Critic loop, and Meta Advantage+ diagnostics.
- [Trailers, playables, and motion](references/trailers-and-playables.md): `Polden` Workshop 3-stage indie trailers, HTML5 MRAID interactive playables, and `renderAt(t)` motion rules.
- [Ad copywriting](references/ad-copywriting.md): Reels/TikTok/Shorts/UAC post copy, truncation windows, `5×5` matrix, policy checks, and Blind Scroll Critic.
- [Paid UA operations](references/paid-ua-ops.md): `$10/day` creative isolation, zero-ATT Meta `CPP`, Apple Ads, Google App Campaigns, SKAN 4.0 schema, Meta AEM, and `ua_guard.ts`.
- [Community and creators](references/community-and-creators.md): streamability, creator seeding, press kits, organic short-form, and Discord ops.

### 6. Launch week and post-launch

- [Launch](references/launch.md): the store page, the audience, launch week, and updates.
- [Live-ops and incidents](references/live-ops-and-incidents.md): Android Vitals, kill switches, live-ops cadence, review watchdog (`store_reviews_watch.ts`), refund defense, and sunsetting.

Store rules, fees, and SDK requirements change several times a year — check the live
store documentation via web or browser before relying on any date, size, or fee.

## The order that works

1. **Accounts.** Enroll each legal entity, complete bank, tax, and ID checks, and sign
   agreements. Those are true owner-only gates, so ask for them in one concise list,
   early.
2. **Name and identity.** Check that the name is free in every store and as a trademark,
   then reserve it. Fix the bundle and package ids for good.
3. **Store pages.** Put up a coming-soon page as soon as you have honest footage.
4. **A real build through each pipe.** Send a rough signed build to each store's private
   test track weeks before launch. This finds the signing, capability, and packaging
   faults while they are cheap.
5. **The release build.** Test what the store installs, with live store settings, on real
   devices (see [test](../test/SKILL.md) and [playtest](../playtest/SKILL.md)). Then
   promote that exact build; do not build again.
6. **Review, then release.** Hold the release for a day when people are around to fix things.

Begin with the store that has the best chance for this game and the least porting. Add
others when the first is stable, and prove a costly port with one real level on the weakest
hardware before you pay for the rest.

## What catches people

- The tested build was not the shipped build. Test keys, fixture stores, and debug flags hide
  crashes that the first real player finds. Launch the release build twice.
- The reviewer could not get in. Give a working account, a way to reach late content and
  each purchase, and short notes on anything unusual.
- The page promised what the build does not do. Screenshots, supported features, languages,
  and controllers must all be true.
- Uploaded, approved, and live are different states. Read back what the store shows after
  every change. When processing is slow, wait and check; do not upload again.
- Each platform needs its own capabilities, privacy answers, age rating, and achievements
  set up before the build that uses them.
- A copied project published to the wrong listing. Check the target id before every upload.

For a rejection, quote the exact rule, reproduce what the reviewer saw on that device, fix
the cause, and answer in a few plain sentences. Appeal only when you followed the rule.

## Acting on a store

Follow the [3-tier automation ladder](references/browser-automation.md): use the store's
API or CLI first (**Tier 1**), then use harness browser control for UI-only console
steps (**Tier 2**, pausing only at login, 2FA, passkeys, or CAPTCHA prompts). Keep signing keys
out of the repository and backed up. Upload private test builds freely. Paying a fee,
signing an agreement, turning on live ad spend, or making a game public needs the
owner's word (**Tier 3**), unless the request already gave it.

Report by store: the state as the store shows it, the build number, what is waiting and
until when, what completed via API vs browser, what remains strictly owner-only, and
what was not tested.
