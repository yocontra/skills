#!/usr/bin/env bun
/**
 * Ingest App Store Connect first-time downloads into PostHog (zero dependencies).
 *
 * Portable Bun CLI for any iOS game:
 * - Reads both `App Downloads Standard` (`app_downloads_total_reported`, true total)
 *   and `App Downloads Detailed` (`app_downloads_reported`, source/campaign splits only).
 * - Filters strictly to `First-time download` rows (excludes redownloads and updates).
 * - Prioritizes `ONGOING` report requests over `ONE_TIME_SNAPSHOT` and keeps only the
 *   newest instance per report date (never sums overlapping requests or instances).
 * - Waits `--settle-days` (default 3) so partial newest-day rows are not locked in.
 * - Attaches rows to synthetic `distinct_id: "asc-analytics"` with `$process_person_profile: false`.
 *
 * Usage:
 *   bun run asc_downloads_ingest.ts --app-id ID --project-id ID
 *     [--days 14] [--settle-days 3] [--after YYYY-MM-DD] [--dry-run] [--json]
 *
 * Env vars (never printed):
 *   ASC_KEY_ID, ASC_ISSUER_ID, ASC_PRIVATE_KEY or ASC_PRIVATE_KEY_PATH
 *   POSTHOG_PROJECT_API_KEY (must match /^phc_[A-Za-z0-9]+$/)
 *   POSTHOG_PERSONAL_API_KEY (required unless --dry-run or --after is set)
 *   POSTHOG_HOST / POSTHOG_API_HOST (capture default: https://us.i.posthog.com; query default: https://us.posthog.com)
 *
 * Exit: 0 success, 1 API/runtime error, 2 bad args or missing env vars.
 */

import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";

export interface JsonApiResource {
  id: string;
  attributes?: Record<string, unknown>;
}

export interface JsonApiList {
  data?: JsonApiResource[];
  links?: { next?: string };
}

export type AscGet = (pathOrUrl: string) => Promise<JsonApiList>;
export type ReportRow = Record<string, string>;

export interface ReportInstance {
  processingDate: string;
  rows: ReportRow[];
}

export interface Dimension {
  column: string;
  property: string;
  fallback: string;
}

export interface DownloadReport {
  reportName: string;
  event: string;
  dimensions: Dimension[];
}

export interface DownloadRow {
  date: string;
  dimensions: Record<string, string>;
  downloads: number;
}

const ASC_API = "https://api.appstoreconnect.apple.com";
const DISTINCT_ID = "asc-analytics";
const DEFAULT_WINDOW_DAYS = 14;
const DEFAULT_SETTLE_DAYS = 3;

const SOURCE_TYPE: Dimension = { column: "Source Type", property: "source_type", fallback: "unknown" };
const TERRITORY: Dimension = { column: "Territory", property: "territory", fallback: "unknown" };
const DEVICE: Dimension = { column: "Device", property: "device", fallback: "unknown" };

export const DOWNLOAD_REPORTS: DownloadReport[] = [
  {
    reportName: "App Downloads Standard",
    event: "app_downloads_total_reported",
    dimensions: [SOURCE_TYPE, { column: "Page Type", property: "page_type", fallback: "none" }, TERRITORY, DEVICE],
  },
  {
    reportName: "App Downloads Detailed",
    event: "app_downloads_reported",
    dimensions: [
      SOURCE_TYPE,
      { column: "Source Info", property: "source_info", fallback: "none" },
      { column: "Campaign", property: "campaign", fallback: "none" },
      TERRITORY,
      DEVICE,
    ],
  },
];

/** Dates on or after this (YYYY-MM-DD) wait to settle before ingesting. */
export const settledBefore = (now: Date, settleDays = DEFAULT_SETTLE_DAYS): string =>
  new Date(now.getTime() - (settleDays - 1) * 86_400_000).toISOString().slice(0, 10);

/** PostHog returns DateTime strings like "2026-10-28 00:00:00.000000". */
export const toReportDate = (value: unknown): string => String(value).slice(0, 10);

const decodeSegment = (buffer: Buffer): string => {
  try {
    return gunzipSync(buffer).toString("utf8");
  } catch {
    return buffer.toString("utf8");
  }
};

/** Parse one TSV segment into rows keyed by header column name. */
export const parseSegment = (text: string): ReportRow[] => {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const lines = trimmed.split(/\r?\n/);
  const header = lines[0]?.split("\t") ?? [];
  return lines.slice(1).map((line) => {
    const cells = line.split("\t");
    const row: ReportRow = {};
    header.forEach((name, i) => {
      row[name] = cells[i] ?? "";
    });
    return row;
  });
};

/** Keeps each `Date` from the newest instance that reports it (never sums overlapping instances). */
export const newestRowsPerDate = (instances: ReportInstance[]): ReportRow[] => {
  const byDate = new Map<string, { processingDate: string; rows: ReportRow[] }>();
  for (const instance of instances) {
    const rowsByDate = new Map<string, ReportRow[]>();
    for (const row of instance.rows) {
      if (!row.Date) continue;
      const list = rowsByDate.get(row.Date) ?? [];
      list.push(row);
      rowsByDate.set(row.Date, list);
    }
    for (const [date, rows] of rowsByDate) {
      const existing = byDate.get(date);
      if (!existing || existing.processingDate <= instance.processingDate) {
        byDate.set(date, { processingDate: instance.processingDate, rows });
      }
    }
  }
  return [...byDate.values()].flatMap((entry) => entry.rows);
};

/** Merges reports across requests (pass ONGOING before ONE_TIME_SNAPSHOT); takes each date once. */
export const mergeRequestRows = (perRequest: ReportRow[][]): ReportRow[] => {
  const taken = new Set<string>();
  const out: ReportRow[] = [];
  for (const rows of perRequest) {
    const dates = new Set(rows.map((r) => r.Date).filter(Boolean));
    for (const row of rows) {
      if (row.Date && !taken.has(row.Date)) out.push(row);
    }
    for (const date of dates) taken.add(date);
  }
  return out;
};

/** Filters to `First-time download` rows only and sums per (date, dimensions). */
export const aggregateRows = (report: DownloadReport, rows: ReportRow[]): DownloadRow[] => {
  const totals = new Map<string, DownloadRow>();
  for (const row of rows) {
    if (!row["Download Type"]?.startsWith("First-time")) continue;
    if (!row.Date) continue;
    const dimensions: Record<string, string> = {};
    for (const dim of report.dimensions) dimensions[dim.property] = row[dim.column] || dim.fallback;
    const key = [row.Date, ...Object.values(dimensions)].join("\t");
    const downloads = Number(row.Counts || 0);
    const existing = totals.get(key);
    if (existing) existing.downloads += downloads;
    else totals.set(key, { date: row.Date, dimensions, downloads });
  }
  return [...totals.values()].sort((a, b) => a.date.localeCompare(b.date) || b.downloads - a.downloads);
};

/** Converts aggregated download rows into PostHog aggregate capture events. */
export const toEvents = (event: string, rows: DownloadRow[]) =>
  rows.map((row) => ({
    event,
    distinct_id: DISTINCT_ID,
    timestamp: `${row.date}T12:00:00Z`,
    properties: {
      report_date: row.date,
      ...row.dimensions,
      downloads: row.downloads,
      platform: "ios",
      $process_person_profile: false,
    },
  }));

function base64Url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function createAscJwt(keyId: string, issuerId: string, privateKeyPem: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = base64Url(JSON.stringify({ iss: issuerId, iat: now, exp: now + 1200, aud: "appstoreconnect-v1" }));
  const data = `${header}.${payload}`;
  const sig = createSign("SHA256").update(data).sign({ key: privateKeyPem, dsaEncoding: "ieee-p1363" });
  return `${data}.${base64Url(sig)}`;
}

async function listAll(get: AscGet, path: string): Promise<JsonApiResource[]> {
  const out: JsonApiResource[] = [];
  let page = await get(path);
  out.push(...(page.data ?? []));
  while (page.links?.next) {
    page = await get(page.links.next);
    out.push(...(page.data ?? []));
  }
  return out;
}

async function findReportId(get: AscGet, requestId: string, name: string): Promise<string | null> {
  const reports = await get(`/v1/analyticsReportRequests/${requestId}/reports?limit=200&filter[name]=${encodeURIComponent(name)}`);
  return reports.data?.[0]?.id ?? null;
}

async function fetchDailyReportRows(get: AscGet, reportId: string, since: string, fetchImpl: typeof fetch): Promise<ReportRow[]> {
  const instances = (await listAll(get, `/v1/analyticsReports/${reportId}/instances?filter[granularity]=DAILY&limit=200`))
    .map((inst) => ({ id: inst.id, processingDate: String(inst.attributes?.processingDate ?? "") }))
    .filter((inst) => inst.processingDate >= since);

  const loaded: ReportInstance[] = [];
  for (const inst of instances) {
    const rows: ReportRow[] = [];
    for (const segment of await listAll(get, `/v1/analyticsReportInstances/${inst.id}/segments?limit=200`)) {
      const url = segment.attributes?.url;
      if (typeof url !== "string") continue;
      const res = await fetchImpl(url);
      if (!res.ok) throw new Error(`segment download ${res.status} for ${reportId}`);
      rows.push(...parseSegment(decodeSegment(Buffer.from(await res.arrayBuffer()))));
    }
    loaded.push({ processingDate: inst.processingDate, rows });
  }
  return newestRowsPerDate(loaded);
}

interface Args {
  appId: string;
  projectId: string;
  days: number;
  settleDays: number;
  after: string | null;
  dryRun: boolean;
  json: boolean;
}

function usage(): string {
  return "Usage: bun run asc_downloads_ingest.ts --app-id ID --project-id ID [--days 14] [--settle-days 3] [--after YYYY-MM-DD] [--dry-run] [--json]";
}

function parseArgs(argv: string[]): Args {
  let appId = "";
  let projectId = "";
  let days = DEFAULT_WINDOW_DAYS;
  let settleDays = DEFAULT_SETTLE_DAYS;
  let after: string | null = null;
  let dryRun = false;
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") {
      console.log(usage());
      process.exit(0);
    } else if (a === "--app-id") appId = argv[++i] ?? "";
    else if (a === "--project-id") projectId = argv[++i] ?? "";
    else if (a === "--days") days = Number(argv[++i]);
    else if (a === "--settle-days") settleDays = Number(argv[++i]);
    else if (a === "--after") after = argv[++i] ?? "";
    else if (a === "--dry-run") dryRun = true;
    else if (a === "--json") json = true;
    else throw new Error(`Unknown flag: ${a}`);
  }

  if (!appId.trim()) throw new Error("--app-id is required");
  if (!projectId.trim()) throw new Error("--project-id is required");
  if (!Number.isFinite(days) || days < 1) throw new Error("--days must be >= 1");
  if (!Number.isFinite(settleDays) || settleDays < 1) throw new Error("--settle-days must be >= 1");
  if (after !== null && !/^\d{4}-\d{2}-\d{2}$/.test(after)) throw new Error("--after must be YYYY-MM-DD");

  return { appId: appId.trim(), projectId: projectId.trim(), days: Math.floor(days), settleDays: Math.floor(settleDays), after, dryRun, json };
}

function getEnv(name: string, alternates: string[] = []): string | undefined {
  for (const k of [name, ...alternates]) {
    const v = process.env[k]?.trim();
    if (v) return v;
  }
  return undefined;
}

async function main(): Promise<void> {
  let args: Args;
  try {
    args = parseArgs(Bun.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    console.error(usage());
    process.exit(2);
  }

  const keyId = getEnv("ASC_KEY_ID");
  const issuerId = getEnv("ASC_ISSUER_ID");
  const rawKey = getEnv("ASC_PRIVATE_KEY");
  const keyPath = getEnv("ASC_PRIVATE_KEY_PATH", ["ASC_KEY_PATH"]);
  if (!keyId || !issuerId || (!rawKey && !keyPath)) {
    console.error("Missing ASC_KEY_ID, ASC_ISSUER_ID, and ASC_PRIVATE_KEY or ASC_PRIVATE_KEY_PATH");
    process.exit(2);
  }

  const captureHost = (getEnv("POSTHOG_HOST") ?? "https://us.i.posthog.com").replace(/\/$/, "");
  const apiHost = (getEnv("POSTHOG_API_HOST", ["POSTHOG_HOST"]) ?? "https://us.posthog.com").replace(/\/$/, "");

  const projectKey = getEnv("POSTHOG_PROJECT_API_KEY", ["EXPO_PUBLIC_POSTHOG_KEY", "NEXT_PUBLIC_POSTHOG_KEY"]);
  const personalKey = getEnv("POSTHOG_PERSONAL_API_KEY");
  if (!args.dryRun) {
    if (!projectKey || !/^phc_[A-Za-z0-9]+$/.test(projectKey)) {
      console.error("POSTHOG_PROJECT_API_KEY is missing or malformed (expected phc_...)");
      process.exit(2);
    }
    if (!args.after && !personalKey) {
      console.error("POSTHOG_PERSONAL_API_KEY is required unless --dry-run or --after is set");
      process.exit(2);
    }
  }

  try {
    const pem = rawKey ? rawKey.replace(/\\n/g, "\n") : readFileSync(resolve(keyPath!), "utf8");
    const token = createAscJwt(keyId, issuerId, pem);
    const get: AscGet = async (pathOrUrl) => {
      const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${ASC_API}${pathOrUrl}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
      if (!res.ok) throw new Error(`ASC ${res.status} on ${pathOrUrl}: ${(await res.text()).slice(0, 240)}`);
      return (await res.json()) as JsonApiList;
    };

    const now = new Date();
    const since = new Date(now.getTime() - args.days * 86_400_000).toISOString().slice(0, 10);
    const until = settledBefore(now, args.settleDays);
    const requests = (await get(`/v1/apps/${encodeURIComponent(args.appId)}/analyticsReportRequests?limit=50`)).data ?? [];
    if (requests.length === 0) throw new Error("No analyticsReportRequests found for this app; create an ONGOING request first.");
    const ordered = [...requests].sort((a, b) => Number(b.attributes?.accessType === "ONGOING") - Number(a.attributes?.accessType === "ONGOING"));

    const summary: Array<{ event: string; buckets: number; pending: number; downloads: number; sent: boolean }> = [];
    for (const report of DOWNLOAD_REPORTS) {
      const perReq: ReportRow[][] = [];
      for (const req of ordered) {
        const rid = await findReportId(get, req.id, report.reportName);
        if (rid) perReq.push(await fetchDailyReportRows(get, rid, since, fetch));
      }
      const rows = aggregateRows(report, mergeRequestRows(perReq).filter((r) => r.Date >= since)).filter((r) => r.date < until);
      let skipDates = new Set<string>();
      if (!args.dryRun && !args.after && rows.length > 0) {
        const q = `SELECT DISTINCT properties.report_date AS d FROM events WHERE event = '${report.event}' AND timestamp >= now() - INTERVAL 120 DAY AND timestamp <= now()`;
        const qRes = await fetch(`${apiHost}/api/projects/${encodeURIComponent(args.projectId)}/query/`, {
          method: "POST",
          headers: { Authorization: `Bearer ${personalKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ query: { kind: "HogQLQuery", query: q } }),
        });
        if (!qRes.ok) throw new Error(`PostHog query ${qRes.status}: ${(await qRes.text()).slice(0, 240)}`);
        const body = (await qRes.json()) as { results?: unknown[][] };
        skipDates = new Set((body.results ?? []).map((row) => toReportDate(row[0])));
      }

      const pending = rows.filter((r) => !skipDates.has(r.date) && (!args.after || r.date > args.after));
      const downloads = pending.reduce((sum, r) => sum + r.downloads, 0);
      let sent = false;
      if (!args.dryRun && pending.length > 0) {
        const batch = toEvents(report.event, pending);
        const capRes = await fetch(`${captureHost}/batch/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ api_key: projectKey, batch }),
        });
        if (!capRes.ok) throw new Error(`PostHog capture ${capRes.status}: ${(await capRes.text()).slice(0, 240)}`);
        sent = true;
      }
      summary.push({ event: report.event, buckets: rows.length, pending: pending.length, downloads, sent });
    }

    if (args.json) {
      console.log(JSON.stringify({ appId: args.appId, projectId: args.projectId, since, until, dryRun: args.dryRun, reports: summary }, null, 2));
    } else {
      console.log(`ASC downloads ingest (${since} .. < ${until}${args.dryRun ? ", dry-run" : ""})`);
      for (const s of summary) {
        console.log(`  ${s.event}: ${s.buckets} settled buckets, ${s.pending} new (${s.downloads} first-time downloads)${s.sent ? " -> SENT" : ""}`);
      }
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

if (import.meta.main) await main();
