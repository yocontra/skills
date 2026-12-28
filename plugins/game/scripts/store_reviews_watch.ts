#!/usr/bin/env bun
/**
 * Monitor store reviews for rating drops and cluster recurring complaint themes.
 *
 * Reads a local review JSON array or fetches the public App Store RSS feed via
 * --app-id. Flags average ratings below --min-rating (default 4.2) and groups
 * low-rating reviews by theme (crash, billing, ads, gameplay, localization).
 *
 * Usage:
 *   bun run store_reviews_watch.ts REVIEWS.json [--min-rating 4.2] [--json]
 *   bun run store_reviews_watch.ts --app-id ID [--country us] [--min-rating 4.2] [--json]
 *
 * Exit: 0 healthy, 1 alert triggered, 2 bad input or fetch error.
 */

import { readFileSync } from "node:fs";

interface Review {
  rating: number;
  title?: string;
  body?: string;
  version?: string;
  date?: string;
  country?: string;
}

const THEMES: Record<string, RegExp> = {
  crash: /\b(crash|freeze|frozen|lag|stuck|black screen|won'?t open|bug|broken)\b/i,
  billing: /\b(charge|refund|scam|subscription|cancel|paywall|price|purchase|restore|bought)\b/i,
  ads: /\b(ad|ads|popup|pop-up|interstitial|unskippable|too many ads)\b/i,
  localization: /\b(translat|language|english only|arabic|spanish|japanese|korean|chinese)\b/i,
  gameplay: /\b(boring|hard|unfair|controls|level|glitch|slow|battery|hot)\b/i,
};

async function fetchItunesReviews(appId: string, country: string): Promise<Review[]> {
  const url = `https://itunes.apple.com/${encodeURIComponent(country)}/rss/customerreviews/id=${encodeURIComponent(appId)}/sortBy=mostRecent/json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`iTunes RSS HTTP ${res.status}`);
  const data = (await res.json()) as {
    feed?: { entry?: Array<Record<string, { label?: string }>> };
  };
  const entries = data.feed?.entry ?? [];
  return entries
    .filter((e) => e["im:rating"]?.label)
    .map((e) => ({
      rating: Number(e["im:rating"]!.label),
      title: e.title?.label ?? "",
      body: e.content?.label ?? "",
      version: e["im:version"]?.label ?? "",
      date: e.updated?.label ?? "",
      country,
    }));
}

function parseArgs(argv: string[]) {
  let file: string | null = null;
  let appId: string | null = null;
  let country = "us";
  let minRating = 4.2;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: bun run store_reviews_watch.ts (REVIEWS.json | --app-id ID [--country us]) [--min-rating 4.2] [--json]",
      );
      process.exit(0);
    } else if (arg === "--app-id") appId = argv[++i] ?? null;
    else if (arg === "--country") country = argv[++i] ?? "us";
    else if (arg === "--min-rating") minRating = Number(argv[++i]);
    else if (arg === "--json") json = true;
    else if (arg.startsWith("-")) throw new Error(`Unknown flag: ${arg}`);
    else if (!file) file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (!file && !appId) throw new Error("Provide REVIEWS.json or --app-id ID");
  return { file, appId, country, minRating, json };
}

async function main(): Promise<void> {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  let reviews: Review[];
  try {
    reviews = args.appId
      ? await fetchItunesReviews(args.appId, args.country)
      : (JSON.parse(readFileSync(args.file!, "utf8")) as Review[]);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }
  if (!Array.isArray(reviews) || reviews.length === 0) {
    console.error("No reviews found");
    process.exit(2);
  }

  const avg = reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length;
  const low = reviews.filter((r) => Number(r.rating) <= 2);
  const themes: Record<string, number> = {};
  const byVersionMap: Record<
    string,
    { count: number; ratingSum: number; lowCount: number; themes: Record<string, number> }
  > = {};
  for (const r of reviews) {
    const ver = (r.version ?? "").trim() || "unknown";
    const bucket = (byVersionMap[ver] ??= { count: 0, ratingSum: 0, lowCount: 0, themes: {} });
    bucket.count += 1;
    bucket.ratingSum += Number(r.rating);
    if (Number(r.rating) <= 2) {
      bucket.lowCount += 1;
      const text = `${r.title ?? ""} ${r.body ?? ""}`;
      for (const [theme, re] of Object.entries(THEMES)) {
        if (re.test(text)) {
          themes[theme] = (themes[theme] ?? 0) + 1;
          bucket.themes[theme] = (bucket.themes[theme] ?? 0) + 1;
        }
      }
    }
  }
  const rankedThemes = Object.entries(themes)
    .sort((a, b) => b[1] - a[1])
    .map(([theme, count]) => ({ theme, count }));

  const versions = Object.entries(byVersionMap)
    .map(([version, v]) => ({
      version,
      count: v.count,
      averageRating: Number((v.ratingSum / v.count).toFixed(2)),
      lowReviewCount: v.lowCount,
      themes: v.themes,
    }))
    .sort((a, b) => b.count - a.count || a.version.localeCompare(b.version));

  const versionRegressions: Array<{
    theme: string;
    version: string;
    versionCount: number;
    otherVersionsCount: number;
    kind: "regression" | "chronic";
  }> = [];
  const knownVersions = versions.filter((v) => v.version !== "unknown");
  if (knownVersions.length >= 2) {
    for (const { theme, count } of rankedThemes) {
      if (count < 2) continue;
      const affected = knownVersions
        .filter((v) => (v.themes[theme] ?? 0) > 0)
        .sort((a, b) => (b.themes[theme] ?? 0) - (a.themes[theme] ?? 0));
      if (affected.length === 0) continue;
      const top = affected[0];
      const topCount = top.themes[theme] ?? 0;
      const otherCount = count - topCount;
      const kind = affected.length === 1 || topCount / count >= 0.75 ? "regression" : "chronic";
      versionRegressions.push({
        theme,
        version: top.version,
        versionCount: topCount,
        otherVersionsCount: otherCount,
        kind,
      });
    }
  }

  const alerts: string[] = [];
  if (avg < args.minRating) {
    alerts.push(`average rating ${avg.toFixed(2)} is below threshold ${args.minRating.toFixed(2)}`);
  }
  if ((themes.crash ?? 0) >= 2) {
    alerts.push(`recurring crash complaints (${themes.crash} low reviews)`);
  }
  if ((themes.billing ?? 0) >= 2) {
    alerts.push(`recurring billing/refund complaints (${themes.billing} low reviews)`);
  }
  for (const reg of versionRegressions) {
    if (reg.kind === "regression") {
      alerts.push(
        `version regression: ${reg.theme} concentrated in v${reg.version} (${reg.versionCount}/${reg.versionCount + reg.otherVersionsCount} low reviews)`,
      );
    }
  }

  const report = {
    pass: alerts.length === 0,
    count: reviews.length,
    averageRating: Number(avg.toFixed(2)),
    minRating: args.minRating,
    lowReviewCount: low.length,
    themes: rankedThemes,
    versions,
    versionRegressions,
    alerts,
  };

  if (args.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`${report.pass ? "PASS" : "ALERT"}: ${report.averageRating}★ across ${report.count} review(s) (${report.lowReviewCount} <= 2★)`);
    for (const a of alerts) console.log(`  ALERT: ${a}`);
    for (const t of rankedThemes) console.log(`  theme ${t.theme}: ${t.count}`);
    for (const v of knownVersions) {
      console.log(`  version ${v.version}: ${v.averageRating}★ across ${v.count} review(s) (${v.lowReviewCount} <= 2★)`);
    }
    for (const reg of versionRegressions) {
      console.log(
        `  ${reg.kind} ${reg.theme}: v${reg.version} (${reg.versionCount} vs ${reg.otherVersionsCount} elsewhere)`,
      );
    }
  }
  process.exit(report.pass ? 0 : 1);
}

await main();
