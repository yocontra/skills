#!/usr/bin/env bun
/**
 * Reconcile raw exports (or fetch live read-only API data) from Meta, RevenueCat,
 * AdMob Reporting, client ILRD, App Store Connect downloads, and PostHog into a
 * flywheel_eval.ts snapshot.
 *
 * Deduplicates ASC download buckets with max(downloads), computes net IAP after
 * store fees and refunds, checks ILRD vs AdMob Reporting drift (> 10%), and
 * preserves cohortAgeDays so immature cohorts are not falsely killed.
 *
 * Usage:
 *   bun run reconcile_snapshot.ts --bundle RAW.json [--out SNAPSHOT.json] [--json]
 *   bun run reconcile_snapshot.ts --live CONFIG.json [--days 14] [--offline] [--out SNAPSHOT.json] [--json]
 *
 * Env vars for --live (never printed; missing tokens degrade cleanly to warnings):
 *   META_ACCESS_TOKEN, POSTHOG_PERSONAL_API_KEY, POSTHOG_HOST / POSTHOG_API_HOST, REVENUECAT_API_KEY
 *
 * Exit: 0 success, 2 bad input.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export interface RawAscRow {
  report_date: string;
  source_type?: string;
  page_type?: string;
  territory?: string;
  device?: string;
  downloads: number;
}

export interface RawGame {
  name: string;
  stage?: string;
  cohortAgeDays?: number;
  storeFeeRate?: number;
  meta?: {
    spend?: number;
    impressions?: number;
    views3s?: number;
    thruplays?: number;
    clicks?: number;
    installs?: number;
    creativeBatchesTested?: number;
    targetCpiCeiling?: number;
  };
  revenueCat?: {
    grossIapRevenue?: number;
    netIapRevenue?: number;
    refunds?: number;
  };
  adMobReport?: { totalRevenue?: number };
  ilrd?: { cohortRevenue?: number };
  variableCost?: number;
  ascDownloads?: RawAscRow[];
  postHog?: {
    totalInstalls?: number;
    d1Retention?: number;
    d7Retention?: number;
    d30Retention?: number;
    crashFreeRate?: number;
  };
}

export interface LiveGameConfig {
  name: string;
  stage?: string;
  cohortAgeDays?: number;
  storeFeeRate?: number;
  variableCost?: number;
  metaAdAccountId?: string;
  metaCampaignId?: string;
  posthogProjectId?: string;
  revenueCatProjectId?: string;
  overrides?: Partial<RawGame>;
}

export interface LiveConfig {
  games: LiveGameConfig[];
}

export interface LiveFetchOptions {
  days?: number;
  offline?: boolean;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}

function dedupAscDownloads(rows: RawAscRow[] = []): number {
  const buckets = new Map<string, number>();
  for (const r of rows) {
    const key = [
      String(r.report_date ?? "").slice(0, 10),
      r.source_type ?? "unknown",
      r.page_type ?? "none",
      r.territory ?? "unknown",
      r.device ?? "unknown",
    ].join("\t");
    const prev = buckets.get(key) ?? 0;
    if (r.downloads > prev) buckets.set(key, r.downloads);
  }
  let total = 0;
  for (const val of buckets.values()) total += val;
  return total;
}

function sumMetaAction(actions: unknown, types: string[]): number | undefined {
  if (!Array.isArray(actions)) return undefined;
  let found = false;
  let sum = 0;
  for (const item of actions) {
    const row = item as { action_type?: string; value?: string | number };
    if (row.action_type && types.includes(row.action_type)) {
      sum += Number(row.value ?? 0);
      found = true;
    }
  }
  return found ? sum : undefined;
}

/** Pull read-only live metrics from Meta, PostHog, and RevenueCat into a RawGame bundle. */
export async function fetchLiveBundle(
  config: LiveConfig,
  opts: LiveFetchOptions = {},
): Promise<{ games: RawGame[]; warnings: string[] }> {
  const days = Math.max(1, Math.floor(opts.days ?? 14));
  const offline = opts.offline ?? false;
  const env = opts.env ?? process.env;
  const fetchFn = opts.fetchImpl ?? fetch;
  const warnings: string[] = [];

  const metaToken = env.META_ACCESS_TOKEN?.trim();
  const phKey = env.POSTHOG_PERSONAL_API_KEY?.trim();
  const phHost = (env.POSTHOG_HOST ?? env.POSTHOG_API_HOST ?? "https://us.posthog.com").replace(/\/$/, "");
  const rcKey = env.REVENUECAT_API_KEY?.trim();

  const games: RawGame[] = [];
  for (const cfg of config.games) {
    const ov = cfg.overrides ?? {};
    const game: RawGame = {
      name: cfg.name,
      stage: cfg.stage ?? ov.stage,
      cohortAgeDays: cfg.cohortAgeDays ?? ov.cohortAgeDays,
      storeFeeRate: cfg.storeFeeRate ?? ov.storeFeeRate,
      variableCost: cfg.variableCost ?? ov.variableCost,
      meta: { ...(ov.meta ?? {}) },
      revenueCat: { ...(ov.revenueCat ?? {}) },
      adMobReport: ov.adMobReport ? { ...ov.adMobReport } : undefined,
      ilrd: ov.ilrd ? { ...ov.ilrd } : undefined,
      ascDownloads: ov.ascDownloads ? [...ov.ascDownloads] : undefined,
      postHog: { ...(ov.postHog ?? {}) },
    };

    if (offline) {
      games.push(game);
      continue;
    }

    if (cfg.metaAdAccountId) {
      if (!metaToken) {
        warnings.push(`${cfg.name}: META_ACCESS_TOKEN missing (skipped Meta live pull)`);
      } else {
        try {
          const actId = cfg.metaAdAccountId.replace(/^act_/, "");
          const targetId = cfg.metaCampaignId || `act_${actId}`;
          const url =
            `https://graph.facebook.com/v21.0/${encodeURIComponent(targetId)}/insights` +
            `?fields=spend,impressions,clicks,actions,video_p25_watched_actions,video_thruplay_watched_actions` +
            `&date_preset=last_${days}d`;
          const res = await fetchFn(url, { headers: { Authorization: `Bearer ${metaToken}` } });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const body = (await res.json()) as { data?: Array<Record<string, unknown>> };
          const row = body.data?.[0];
          if (row) {
            game.meta = {
              ...game.meta,
              spend: row.spend != null ? Number(row.spend) : game.meta?.spend,
              impressions: row.impressions != null ? Number(row.impressions) : game.meta?.impressions,
              clicks: row.clicks != null ? Number(row.clicks) : game.meta?.clicks,
              views3s: sumMetaAction(row.actions, ["video_view"]) ?? sumMetaAction(row.video_p25_watched_actions, ["video_view"]) ?? game.meta?.views3s,
              thruplays: sumMetaAction(row.video_thruplay_watched_actions, ["video_view"]) ?? game.meta?.thruplays,
              installs:
                sumMetaAction(row.actions, ["mobile_app_install", "omni_app_install"]) ??
                game.meta?.installs,
            };
          }
        } catch (err) {
          warnings.push(`${cfg.name}: Meta live pull failed (${err instanceof Error ? err.message : String(err)})`);
        }
      }
    }

    if (cfg.posthogProjectId) {
      if (!phKey) {
        warnings.push(`${cfg.name}: POSTHOG_PERSONAL_API_KEY missing (skipped PostHog live pull)`);
      } else {
        try {
          const query = async (hogql: string) => {
            const res = await fetchFn(`${phHost}/api/projects/${encodeURIComponent(cfg.posthogProjectId!)}/query/`, {
              method: "POST",
              headers: { Authorization: `Bearer ${phKey}`, "Content-Type": "application/json" },
              body: JSON.stringify({ query: { kind: "HogQLQuery", query: hogql } }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const body = (await res.json()) as { results?: unknown[][] };
            return body.results ?? [];
          };

          const ilrdRows = await query(
            `SELECT sum(coalesce(toFloat(properties.revenueMicros), 0) / 1000000.0) FROM events WHERE event IN ('ad_revenue', 'ad_revenue_paid') AND timestamp >= now() - INTERVAL ${days} DAY AND timestamp <= now()`,
          );
          const ilrdVal = Number(ilrdRows[0]?.[0] ?? 0);
          if (Number.isFinite(ilrdVal) && (ilrdVal > 0 || !game.ilrd)) {
            game.ilrd = { cohortRevenue: ilrdVal };
          }

          const ascRows = await query(
            `SELECT sum(d) FROM (SELECT max(toInt(coalesce(properties.downloads, 0))) AS d FROM events WHERE event = 'app_downloads_total_reported' AND timestamp >= now() - INTERVAL ${days} DAY AND timestamp <= now() GROUP BY substring(toString(properties.report_date), 1, 10), properties.source_type, properties.page_type, properties.territory, properties.device)`,
          );
          const ascVal = Number(ascRows[0]?.[0] ?? 0);
          if (Number.isFinite(ascVal) && ascVal > 0 && !game.postHog?.totalInstalls) {
            game.postHog = { ...game.postHog, totalInstalls: ascVal };
          }

          const retRows = await query(
            `WITH installs AS (SELECT distinct_id, min(toDate(timestamp)) AS d0 FROM events WHERE event IN ('Application Installed', 'first_play') AND timestamp >= now() - INTERVAL ${Math.max(days, 14)} DAY AND timestamp <= now() GROUP BY distinct_id) SELECT countIf(d1_hit) / nullIf(count(), 0), countIf(d7_hit) / nullIf(count(), 0) FROM (SELECT i.distinct_id, max(toDate(e.timestamp) = i.d0 + 1) AS d1_hit, max(toDate(e.timestamp) = i.d0 + 7) AS d7_hit FROM installs i LEFT JOIN events e ON e.distinct_id = i.distinct_id AND e.event IN ('Application Opened', '$screen', 'first_play') AND e.timestamp <= now() GROUP BY i.distinct_id)`,
          );
          const d1 = retRows[0]?.[0];
          const d7 = retRows[0]?.[1];
          if (d1 != null && Number.isFinite(Number(d1))) game.postHog = { ...game.postHog, d1Retention: Number(d1) };
          if (d7 != null && Number.isFinite(Number(d7))) game.postHog = { ...game.postHog, d7Retention: Number(d7) };
        } catch (err) {
          warnings.push(`${cfg.name}: PostHog live pull failed (${err instanceof Error ? err.message : String(err)})`);
        }
      }
    }

    if (cfg.revenueCatProjectId) {
      if (!rcKey) {
        warnings.push(`${cfg.name}: REVENUECAT_API_KEY missing (skipped RevenueCat live pull)`);
      } else {
        try {
          const url = `https://api.revenuecat.com/v2/projects/${encodeURIComponent(cfg.revenueCatProjectId)}/metrics/overview`;
          const res = await fetchFn(url, { headers: { Authorization: `Bearer ${rcKey}` } });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const body = (await res.json()) as { metrics?: Array<{ id?: string; value?: number }> };
          const rev = body.metrics?.find((m) => m.id === "revenue")?.value;
          if (typeof rev === "number" && Number.isFinite(rev)) {
            game.revenueCat = { ...game.revenueCat, grossIapRevenue: rev };
          }
        } catch (err) {
          warnings.push(`${cfg.name}: RevenueCat live pull failed (${err instanceof Error ? err.message : String(err)})`);
        }
      }
    }

    games.push(game);
  }

  return { games, warnings };
}

export function reconcileGames(list: RawGame[], initialWarnings: string[] = []) {
  const warnings = [...initialWarnings];
  const games = list.map((g) => {
    const meta = g.meta ?? {};
    const rc = g.revenueCat ?? {};
    const ph = g.postHog ?? {};
    const ascTotal = dedupAscDownloads(g.ascDownloads);
    const admobTotal = g.adMobReport?.totalRevenue ?? null;
    const ilrdCohort = g.ilrd?.cohortRevenue ?? null;

    let adRevenue = ilrdCohort ?? admobTotal ?? 0;
    if (admobTotal !== null && ilrdCohort !== null && admobTotal > 0) {
      const drift = Math.abs(admobTotal - ilrdCohort) / admobTotal;
      if (drift > 0.1) {
        warnings.push(`${g.name}: ILRD ($${ilrdCohort.toFixed(2)}) drifts ${(drift * 100).toFixed(1)}% from AdMob report ($${admobTotal.toFixed(2)})`);
      }
      adRevenue = ilrdCohort;
    } else if (ilrdCohort === null && admobTotal !== null) {
      warnings.push(`${g.name}: using unsegmented AdMob report total (wire client ILRD for cohort-exact attribution)`);
    }

    return {
      name: g.name,
      stage: g.stage ?? null,
      cohortAgeDays: g.cohortAgeDays ?? null,
      spend: meta.spend ?? 0,
      impressions: meta.impressions ?? 0,
      views3s: meta.views3s ?? null,
      thruplays: meta.thruplays ?? null,
      clicks: meta.clicks ?? null,
      installs: meta.installs ?? 0,
      totalInstalls: ph.totalInstalls ?? (ascTotal > 0 ? ascTotal : null),
      ascSettledFirstDownloads: ascTotal,
      d1Retention: ph.d1Retention ?? null,
      d7Retention: ph.d7Retention ?? null,
      d30Retention: ph.d30Retention ?? null,
      crashFreeRate: ph.crashFreeRate ?? null,
      storeFeeRate: g.storeFeeRate ?? 0.15,
      refunds: rc.refunds ?? 0,
      grossIapRevenue: rc.grossIapRevenue ?? 0,
      ...(rc.netIapRevenue != null ? { netIapRevenue: rc.netIapRevenue } : {}),
      adRevenue: Number(adRevenue.toFixed(4)),
      variableCost: g.variableCost ?? 0,
      creativeBatchesTested: meta.creativeBatchesTested ?? 1,
      targetCpiCeiling: meta.targetCpiCeiling ?? null,
    };
  });
  return { warnings, games };
}

function usage(): string {
  return "Usage: bun run reconcile_snapshot.ts (--bundle RAW.json | --live CONFIG.json [--days 14] [--offline]) [--out SNAPSHOT.json] [--json]";
}

function parseArgs(argv: string[]) {
  let bundle: string | null = null;
  let live: string | null = null;
  let days = 14;
  let offline = false;
  let out: string | null = null;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(usage());
      process.exit(0);
    } else if (arg === "--bundle") bundle = argv[++i] ?? null;
    else if (arg === "--live") live = argv[++i] ?? null;
    else if (arg === "--days") days = Number(argv[++i]);
    else if (arg === "--offline") offline = true;
    else if (arg === "--out") out = argv[++i] ?? null;
    else if (arg === "--json") json = true;
    else throw new Error(`Unknown flag: ${arg}`);
  }
  if ((bundle && live) || (!bundle && !live)) throw new Error("Provide exactly one of --bundle RAW.json or --live CONFIG.json");
  if (!Number.isFinite(days) || days < 1) throw new Error("--days must be >= 1");
  return { bundle, live, days, offline, out, json };
}

async function main(): Promise<void> {
  let args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    console.error(usage());
    process.exit(2);
  }

  let payload: ReturnType<typeof reconcileGames>;
  if (args.live) {
    let cfg: LiveConfig;
    try {
      cfg = JSON.parse(readFileSync(args.live, "utf8")) as LiveConfig;
    } catch (err) {
      console.error(`Failed to read JSON ${args.live}: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(2);
    }
    if (!Array.isArray(cfg?.games) || cfg.games.length === 0) {
      console.error("Live config JSON must contain a non-empty 'games' array");
      process.exit(2);
    }
    const fetched = await fetchLiveBundle(cfg, { days: args.days, offline: args.offline });
    payload = reconcileGames(fetched.games, fetched.warnings);
  } else {
    let raw: { games?: RawGame[] } & RawGame;
    try {
      raw = JSON.parse(readFileSync(args.bundle!, "utf8")) as typeof raw;
    } catch (err) {
      console.error(`Failed to read JSON ${args.bundle}: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(2);
    }
    const list = Array.isArray(raw?.games) ? raw.games : raw?.name ? [raw] : [];
    if (list.length === 0) {
      console.error("Bundle JSON must contain a game object or non-empty 'games' array");
      process.exit(2);
    }
    payload = reconcileGames(list);
  }

  if (args.out) {
    mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    writeFileSync(args.out, JSON.stringify(payload, null, 2) + "\n");
  }
  if (args.json || !args.out) console.log(JSON.stringify(payload, null, 2));
  else console.log(`Reconciled ${payload.games.length} game(s) -> ${args.out} (${payload.warnings.length} warning(s))`);
}

if (import.meta.main) await main();
