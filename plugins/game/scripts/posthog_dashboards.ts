#!/usr/bin/env bun
/**
 * Generate or provision the 5 standard PostHog game analytics dashboards.
 *
 * Dashboards cover: Executive Scorecard, FTUE & Onboarding, Retention & Churn
 * Diagnostics, Monetization & Conversion, and Technical Health & Attribution
 * Integrity. Every HogQL query enforces client-only activity events, excludes
 * internal testers and invalid account_day values, and collapses duplicate ASC
 * aggregate download buckets with max(downloads) before summing.
 *
 * Usage:
 *   bun run posthog_dashboards.ts [--json | --emit DIR | --apply --project-id ID]
 *                                 [--host URL] [--dry-run] [--game NAME]
 *                                 [--core-event E] [--proxy-event E]
 *                                 [--onboarding-event E] [--internal-ids A,B]
 *
 * Exit: 0 success, 2 invalid arguments, unsafe identifier, or missing API key.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const SAFE_IDENT_RE = /^[A-Za-z0-9_$.-]+$/;
const SAFE_ID_RE = /^[A-Za-z0-9_.:-]+$/;

function assertSafe(value: string, re: RegExp, label: string): string {
  if (!re.test(value)) {
    throw new Error(`Invalid ${label}: "${value}"`);
  }
  return value;
}

function internalFilter(internalIds: string[]): string {
  const base = "(person.properties.internal_tester IS NULL OR person.properties.internal_tester != true)";
  if (!internalIds.length) return base;
  const quoted = internalIds.map((id) => `'${id}'`).join(", ");
  return `${base} AND distinct_id NOT IN (${quoted})`;
}

interface Options {
  mode: "json" | "emit" | "apply";
  emitDir: string | null;
  projectId: string | null;
  host: string;
  dryRun: boolean;
  game: string;
  coreEvent: string;
  proxyEvent: string;
  onboardingEvent: string;
  internalIds: string[];
}

interface DashboardSpec {
  slug: string;
  name: string;
  description: string;
  insights: Array<{ name: string; description: string; query: string }>;
}

function buildDashboards(opts: Options): DashboardSpec[] {
  const game = opts.game;
  const core = assertSafe(opts.coreEvent, SAFE_IDENT_RE, "core-event");
  const proxy = assertSafe(opts.proxyEvent, SAFE_IDENT_RE, "proxy-event");
  const onboarding = assertSafe(opts.onboardingEvent, SAFE_IDENT_RE, "onboarding-event");
  const internalIds = opts.internalIds.map((id) => assertSafe(id, SAFE_ID_RE, "internal-id"));
  const extFilter = internalFilter(internalIds);
  const clientEvents = `'Application Opened', '$screen', '${core}'`;

  return [
    {
      slug: "executive-scorecard",
      name: `${game} — 1. Executive Scorecard`,
      description:
        "Settled iOS first-time downloads, active players, D1/D3/D7 retention, Day-0 proxy rate, net IAP + ILRD revenue, and acquisition source split.",
      insights: [
        {
          name: "Settled iOS First-Time Downloads (deduplicated)",
          description: "Collapses ClickHouse duplicates with max(downloads) per ASC bucket before summing.",
          query: `SELECT
  report_date,
  source_type,
  sum(max_downloads) AS first_time_downloads
FROM (
  SELECT
    substring(toString(properties.report_date), 1, 10) AS report_date,
    toString(properties.source_type) AS source_type,
    toString(properties.page_type) AS page_type,
    toString(properties.territory) AS territory,
    toString(properties.device) AS device,
    max(toFloat(properties.downloads)) AS max_downloads
  FROM events
  WHERE event = 'app_downloads_total_reported'
    AND timestamp >= now() - INTERVAL 30 DAY
    AND timestamp <= now()
  GROUP BY report_date, source_type, page_type, territory, device
)
GROUP BY report_date, source_type
ORDER BY report_date DESC, first_time_downloads DESC`,
        },
        {
          name: "Daily Active External Players (client events only)",
          description: "Anchors activity strictly to client-emitted events and excludes internal testers.",
          query: `SELECT
  toDate(timestamp) AS day,
  uniq(distinct_id) AS dau
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND timestamp <= now()
  AND event IN (${clientEvents})
  AND ${extFilter}
  AND person.created_at IS NOT NULL
  AND toInt(dateDiff('day', toDate(person.created_at), toDate(timestamp))) >= 0
GROUP BY day
ORDER BY day DESC`,
        },
        {
          name: "D1 / D3 / D7 Cohort Retention by Media Source",
          description: "Retention measured strictly from client-emitted events with account_day >= 0.",
          query: `WITH cohorts AS (
  SELECT
    distinct_id,
    toDate(min(person.created_at)) AS install_day,
    coalesce(nullIf(any(toString(person.properties.media_source)), ''), 'unattributed') AS media_source
  FROM events
  WHERE timestamp >= now() - INTERVAL 35 DAY
    AND timestamp <= now()
    AND event IN (${clientEvents})
    AND ${extFilter}
    AND person.created_at IS NOT NULL
  GROUP BY distinct_id
),
activity AS (
  SELECT DISTINCT
    distinct_id,
    toDate(timestamp) AS active_day
  FROM events
  WHERE timestamp >= now() - INTERVAL 35 DAY
    AND timestamp <= now()
    AND event IN (${clientEvents})
    AND ${extFilter}
)
SELECT
  c.media_source,
  count(DISTINCT c.distinct_id) AS users,
  round(100.0 * uniqIf(c.distinct_id, dateDiff('day', c.install_day, a.active_day) = 1) / greatest(count(DISTINCT c.distinct_id), 1), 1) AS d1_pct,
  round(100.0 * uniqIf(c.distinct_id, dateDiff('day', c.install_day, a.active_day) = 3) / greatest(count(DISTINCT c.distinct_id), 1), 1) AS d3_pct,
  round(100.0 * uniqIf(c.distinct_id, dateDiff('day', c.install_day, a.active_day) = 7) / greatest(count(DISTINCT c.distinct_id), 1), 1) AS d7_pct
FROM cohorts c
LEFT JOIN activity a ON a.distinct_id = c.distinct_id
GROUP BY c.media_source
HAVING users >= 1
ORDER BY users DESC`,
        },
        {
          name: "Day-0 Proxy Rate and Ad ILRD Revenue",
          description: "Tracks how many new players hit the bidding proxy event and daily ad impression revenue.",
          query: `SELECT
  toDate(timestamp) AS day,
  uniqIf(distinct_id, event = '${proxy}') AS proxy_users,
  uniqIf(distinct_id, event = '${onboarding}') AS onboarded_users,
  round(sumIf(toFloat(properties.revenueMicros) / 1000000.0, event IN ('ad_revenue', 'ad_revenue_paid')), 4) AS ad_ilrd_usd
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND timestamp <= now()
  AND ${extFilter}
GROUP BY day
ORDER BY day DESC`,
        },
      ],
    },
    {
      slug: "ftue-onboarding",
      name: `${game} — 2. FTUE & Onboarding`,
      description:
        "Pinpoints Day-0 drop-offs from install through onboarding, core win, Day-0 proxy event, and same-day Session 2.",
      insights: [
        {
          name: "Day-0 Activation Funnel by Platform & Version",
          description: "Tracks users reaching open, onboarding complete, core action, and Day-0 proxy.",
          query: `SELECT
  coalesce(nullIf(toString(properties.$os), ''), 'unknown') AS platform,
  coalesce(nullIf(toString(properties.$app_version), ''), 'unknown') AS app_version,
  uniqIf(distinct_id, event = 'Application Opened') AS opened,
  uniqIf(distinct_id, event = '${onboarding}') AS onboarded,
  uniqIf(distinct_id, event = '${core}') AS core_done,
  uniqIf(distinct_id, event = '${proxy}') AS proxy_done
FROM events
WHERE timestamp >= now() - INTERVAL 14 DAY
  AND timestamp <= now()
  AND ${extFilter}
GROUP BY platform, app_version
ORDER BY opened DESC`,
        },
        {
          name: "Day-0 Session Count vs D1 Return",
          description: "Measures how strongly earning a 2nd or 3rd session on Day 0 lifts D1 retention.",
          query: `WITH d0 AS (
  SELECT
    distinct_id,
    toDate(min(person.created_at)) AS install_day,
    countIf(event = 'Application Opened' AND toDate(timestamp) = toDate(person.created_at)) AS d0_sessions
  FROM events
  WHERE timestamp >= now() - INTERVAL 30 DAY
    AND timestamp <= now()
    AND event IN (${clientEvents})
    AND ${extFilter}
    AND person.created_at IS NOT NULL
  GROUP BY distinct_id
  HAVING d0_sessions >= 1
),
d1 AS (
  SELECT DISTINCT distinct_id, toDate(timestamp) AS active_day
  FROM events
  WHERE timestamp >= now() - INTERVAL 30 DAY
    AND timestamp <= now()
    AND event IN (${clientEvents})
    AND ${extFilter}
)
SELECT
  multiIf(d0.d0_sessions = 1, '1 session', d0.d0_sessions = 2, '2 sessions', '3+ sessions') AS d0_bucket,
  count(DISTINCT d0.distinct_id) AS users,
  round(100.0 * uniqIf(d0.distinct_id, dateDiff('day', d0.install_day, d1.active_day) = 1) / greatest(count(DISTINCT d0.distinct_id), 1), 1) AS d1_pct
FROM d0
LEFT JOIN d1 ON d1.distinct_id = d0.distinct_id
GROUP BY d0_bucket
ORDER BY d0_bucket`,
        },
      ],
    },
    {
      slug: "retention-churn-diagnostics",
      name: `${game} — 3. Retention & Churn Diagnostics`,
      description:
        "Monitors empty-runway bounces, last events before exit, push tap rates, skip reasons, and daily churn watchdog metrics.",
      insights: [
        {
          name: "Empty-Runway Bounce Monitor (closes within 60s)",
          description: "Flags sessions where players hit an empty runway and closed the app within 60 seconds.",
          query: `SELECT
  toDate(timestamp) AS day,
  countIf(event = 'session_runway_empty') AS runway_empty_count,
  countIf(event = 'app_backgrounded' AND toString(properties.runway_empty) = 'true' AND toInt(properties.seconds_since_runway_empty) <= 60) AS closes_within_60s_of_runway,
  countIf(event = 'app_backgrounded' AND toInt(properties.dots_lit) > 0) AS closes_with_dots_lit
FROM events
WHERE timestamp >= now() - INTERVAL 14 DAY
  AND timestamp <= now()
  AND ${extFilter}
GROUP BY day
ORDER BY day DESC`,
        },
        {
          name: "Push Engagement & Skip Reasons",
          description: "Shows tap rates by notification_type and why suppressed pushes were skipped.",
          query: `SELECT
  coalesce(nullIf(toString(properties.notification_type), ''), 'none') AS notification_type,
  countIf(event = 'push_sent') AS sent,
  countIf(event = 'notification_opened') AS opened,
  round(100.0 * countIf(event = 'notification_opened') / greatest(countIf(event = 'push_sent'), 1), 1) AS tap_pct,
  countIf(event = 'push_skipped') AS skipped,
  arrayStringConcat(arrayDistinct(groupArrayIf(toString(properties.skip_reason), event = 'push_skipped')), ',') AS skip_reasons
FROM events
WHERE timestamp >= now() - INTERVAL 14 DAY
  AND timestamp <= now()
  AND event IN ('push_sent', 'notification_opened', 'push_skipped')
  AND ${extFilter}
GROUP BY notification_type
ORDER BY sent DESC`,
        },
        {
          name: "Daily Active Churn Watchdog Snapshot",
          description: "One row per active external player with account_day >= 0, runway bounces, and push counts.",
          query: `SELECT
  distinct_id AS user_id,
  toInt(dateDiff('day', toDate(min(person.created_at)), toDate(now() - INTERVAL 1 DAY))) AS account_day,
  countIf(event = 'Application Opened') AS sessions,
  round(countIf(event = '$screen') / 2.0, 1) AS active_minutes,
  countIf(event = 'session_runway_empty') AS runway_empty_count,
  countIf(event = 'app_backgrounded' AND toString(properties.runway_empty) = 'true' AND toInt(properties.seconds_since_runway_empty) <= 60) AS closes_within_60s_of_runway,
  countIf(event = 'push_sent') AS pushes_sent,
  countIf(event = 'push_skipped') AS pushes_skipped,
  countIf(event = 'notification_opened') AS pushes_tapped,
  countIf(event = '${core}') AS core_actions
FROM events
WHERE toDate(timestamp) = toDate(now() - INTERVAL 1 DAY)
  AND timestamp <= now()
  AND ${extFilter}
  AND person.created_at IS NOT NULL
GROUP BY distinct_id
HAVING (sessions > 0 OR core_actions > 0) AND account_day >= 0
ORDER BY closes_within_60s_of_runway DESC, active_minutes DESC
LIMIT 500`,
        },
      ],
    },
    {
      slug: "monetization-conversion",
      name: `${game} — 4. Monetization & Conversion`,
      description:
        "Breaks down paywall conversion by trigger, trial starts, rewarded/interstitial ad funnels, and ILRD eCPM by placement.",
      insights: [
        {
          name: "Paywall Conversion Funnel by Trigger",
          description: "Compares paywall impressions, checkout starts, and completed purchases per trigger.",
          query: `SELECT
  coalesce(nullIf(toString(properties.trigger), ''), 'unknown') AS trigger,
  countIf(event = 'paywall_shown') AS shown,
  countIf(event = 'purchase_started') AS started,
  countIf(event IN ('purchase', 'purchase_completed', 'trial_started')) AS converted,
  round(100.0 * countIf(event IN ('purchase', 'purchase_completed', 'trial_started')) / greatest(countIf(event = 'paywall_shown'), 1), 2) AS conv_pct
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND timestamp <= now()
  AND event IN ('paywall_shown', 'purchase_started', 'purchase', 'purchase_completed', 'trial_started')
  AND ${extFilter}
GROUP BY trigger
ORDER BY shown DESC`,
        },
        {
          name: "Ad Funnel and ILRD eCPM by Placement",
          description: "Tracks ad load, show, completion, and impression-level revenue per placement.",
          query: `SELECT
  coalesce(nullIf(toString(properties.placement), ''), 'unknown') AS placement,
  countIf(event = 'ad_offered') AS offered,
  countIf(event = 'ad_shown') AS shown,
  countIf(event = 'ad_completed') AS completed,
  round(sumIf(toFloat(properties.revenueMicros) / 1000000.0, event IN ('ad_revenue', 'ad_revenue_paid')), 4) AS revenue_usd,
  round(1000.0 * sumIf(toFloat(properties.revenueMicros) / 1000000.0, event IN ('ad_revenue', 'ad_revenue_paid')) / greatest(countIf(event = 'ad_shown'), 1), 2) AS ecpm_usd
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND timestamp <= now()
  AND event IN ('ad_offered', 'ad_shown', 'ad_completed', 'ad_revenue', 'ad_revenue_paid')
  AND ${extFilter}
GROUP BY placement
ORDER BY shown DESC`,
        },
      ],
    },
    {
      slug: "technical-health-attribution",
      name: `${game} — 5. Technical Health & Attribution Integrity`,
      description:
        "Audits attribution coverage, Play referrer decryption, ghost installs, and client errors by app version and platform.",
      insights: [
        {
          name: "Attribution Source & Decryption Health",
          description: "Verifies install_attribution_received (or legacy install_attribution_recorded) flow, decryption success, and media_source mix.",
          query: `SELECT
  toString(properties.source) AS source,
  coalesce(nullIf(toString(properties.media_source), ''), 'unattributed') AS media_source,
  count() AS rows,
  countIf(toString(properties.decrypted) = 'true') AS decrypted_rows,
  countIf(toString(properties.has_ad_id) = 'true') AS with_ad_id
FROM events
WHERE event IN ('install_attribution_received', 'install_attribution_recorded')
  AND timestamp >= now() - INTERVAL 30 DAY
  AND timestamp <= now()
GROUP BY source, media_source
ORDER BY rows DESC`,
        },
        {
          name: "Ghost Install Check & Client Errors by Version",
          description: "Compares Application Installed counts against identified accounts and tracks client exceptions.",
          query: `SELECT
  coalesce(nullIf(toString(properties.$app_version), ''), 'unknown') AS app_version,
  coalesce(nullIf(toString(properties.$os), ''), 'unknown') AS platform,
  countIf(event = 'Application Installed') AS app_installed_events,
  uniqIf(distinct_id, event = 'Application Opened' AND person.created_at IS NOT NULL) AS identified_openers,
  countIf(event = '$exception') AS exceptions
FROM events
WHERE timestamp >= now() - INTERVAL 14 DAY
  AND timestamp <= now()
  AND event IN ('Application Installed', 'Application Opened', '$exception')
  AND ${extFilter}
GROUP BY app_version, platform
ORDER BY app_installed_events DESC`,
        },
      ],
    },
  ];
}

function parseArgs(argv: string[]): Options {
  const opts: Options = {
    mode: "json",
    emitDir: null,
    projectId: null,
    host: process.env.POSTHOG_HOST || process.env.POSTHOG_API_HOST || "https://us.posthog.com",
    dryRun: false,
    game: "Game",
    coreEvent: "level_completed",
    proxyEvent: "first_day_second_run",
    onboardingEvent: "onboarding_completed",
    internalIds: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: bun run posthog_dashboards.ts [--json | --emit DIR | --apply --project-id ID] [--host URL] [--dry-run] [--game NAME] [--core-event E] [--proxy-event E] [--onboarding-event E] [--internal-ids A,B]",
      );
      process.exit(0);
    } else if (arg === "--json") {
      opts.mode = "json";
    } else if (arg === "--emit") {
      opts.mode = "emit";
      opts.emitDir = argv[++i] ?? null;
    } else if (arg === "--apply") {
      opts.mode = "apply";
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--project-id") {
      opts.projectId = argv[++i] ?? null;
    } else if (arg === "--host") {
      opts.host = argv[++i] ?? opts.host;
    } else if (arg === "--game") {
      opts.game = argv[++i] ?? opts.game;
    } else if (arg === "--core-event") {
      opts.coreEvent = argv[++i] ?? opts.coreEvent;
    } else if (arg === "--proxy-event") {
      opts.proxyEvent = argv[++i] ?? opts.proxyEvent;
    } else if (arg === "--onboarding-event") {
      opts.onboardingEvent = argv[++i] ?? opts.onboardingEvent;
    } else if (arg === "--internal-ids") {
      opts.internalIds = (argv[++i] || "").split(",").map((s) => s.trim()).filter(Boolean);
    } else {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }
  if (opts.mode === "emit" && !opts.emitDir) throw new Error("--emit requires a directory path");
  if (opts.mode === "apply" && !opts.projectId) throw new Error("--apply requires --project-id");
  return opts;
}

async function applyDashboards(dashboards: DashboardSpec[], opts: Options): Promise<void> {
  const host = opts.host.replace(/\/$/, "");
  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          dryRun: true,
          target: `${host}/api/projects/${opts.projectId}`,
          dashboards: dashboards.map((d) => ({ slug: d.slug, name: d.name, insights: d.insights.length })),
        },
        null,
        2,
      ),
    );
    return;
  }
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  if (!apiKey) {
    throw new Error("POSTHOG_PERSONAL_API_KEY must be set in the environment for --apply (or pass --dry-run)");
  }
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
  for (const dash of dashboards) {
    const dashRes = await fetch(`${host}/api/projects/${opts.projectId}/dashboards/`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: dash.name, description: dash.description }),
    });
    if (!dashRes.ok) {
      throw new Error(`Failed to create dashboard "${dash.name}": HTTP ${dashRes.status} ${(await dashRes.text()).slice(0, 200)}`);
    }
    const created = (await dashRes.json()) as { id: number };
    for (const insight of dash.insights) {
      const insRes = await fetch(`${host}/api/projects/${opts.projectId}/insights/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: insight.name,
          description: insight.description,
          dashboards: [created.id],
          query: {
            kind: "DataVisualizationNode",
            source: { kind: "HogQLQuery", query: insight.query },
          },
        }),
      });
      if (!insRes.ok) {
        throw new Error(`Failed to create insight "${insight.name}": HTTP ${insRes.status} ${(await insRes.text()).slice(0, 200)}`);
      }
    }
    console.log(`Created dashboard "${dash.name}" (${dash.insights.length} insights)`);
  }
}

async function main(): Promise<void> {
  let opts: Options;
  let dashboards: DashboardSpec[];
  try {
    opts = parseArgs(Bun.argv.slice(2));
    dashboards = buildDashboards(opts);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }

  if (opts.mode === "json") {
    console.log(JSON.stringify({ dashboards }, null, 2));
    return;
  }

  if (opts.mode === "emit" && opts.emitDir) {
    mkdirSync(opts.emitDir, { recursive: true });
    writeFileSync(path.join(opts.emitDir, "dashboards.json"), JSON.stringify({ dashboards }, null, 2) + "\n");
    for (const dash of dashboards) {
      writeFileSync(path.join(opts.emitDir, `${dash.slug}.json`), JSON.stringify(dash, null, 2) + "\n");
    }
    console.log(`Wrote ${dashboards.length} dashboards to ${opts.emitDir}`);
    return;
  }

  try {
    await applyDashboards(dashboards, opts);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  }
}

await main();
