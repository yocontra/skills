---
name: publish
description: Ship and market a game across App Store, Apple TV, Mac, Google Play, Google TV, Steam, Steam Deck, Xbox, and web — store pages, IG Reels, ASO, paid ads (Apple, Google/AdMob, Meta), ratings, review, launch, updates. Use for "get my game on Steam", "submit to the App Store", "market my game", "my build was rejected".
argument-hint: "[stores, or the rejection]"
effort: medium
---

$ARGUMENTS

# Publish a game

Uploading is the short part. Most of the calendar is waiting: identity checks, mandatory
periods, and reviews. Start every clock you can on day one, then build during the wait.

[The bar](../../shared/bar.md) holds the rules that every build and capture must meet.

- [Phones and TV](references/phones-and-tv.md): App Store, Apple TV, Mac, Google Play, Google TV.
- [Steam and Xbox](references/steam-and-xbox.md): PC, handhelds, and consoles.
- [Global distribution and regional rules](references/territories.md): worldwide availability, automatic store licensing gates, and regulated markets (China, Korea, Vietnam, EU, Germany, Japan).
- [Launch](references/launch.md): the store page, the audience, launch week, and updates.
- [Marketing, Reels, and UA](references/marketing.md): Instagram Reels creative, ASO, `PPO`/`CPP` tests, Apple Ads, and Google App Campaigns.

Store rules change several times a year. The facts in these pages were read in December
2026, so confirm any date, size, or fee on the store's own page before you rely on it.

## The order that works

1. **Accounts.** Enroll each legal entity, sign agreements, and give bank and tax details.
   Only the owner can do these, so ask for all of them in one list, early.
2. **Name and identity.** Check that the name is free in every store and as a trademark,
   then reserve it. Fix the bundle and package ids for good.
3. **Store pages.** Put up a coming-soon page as soon as you have honest footage.
4. **A real build through each pipe.** Send a rough signed build to each store's private
   test track weeks before launch. This finds the signing, capability, and packaging
   faults while they are cheap.
5. **The release build.** Test what the store installs, with live store settings, on real
   devices. Then promote that exact build; do not build again.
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

Prepare everything and use the store's API or CLI where there is one. Keep signing keys out
of the repository and backed up. Upload private test builds freely. Paying a fee, signing an
agreement, or making a game public needs the owner's word, unless the request already gave
it.

Report by store: the state as the store shows it, the build number, what is waiting and
until when, what only the owner can do, and what was not tested.
