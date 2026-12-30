#!/usr/bin/env bun
/**
 * Read-only multi-game service setup checker.
 *
 * Prints one aligned table (checks x N games) verifying live web/legal pages,
 * visible non-canvas homepage text, app-ads.txt publisher parity, GitHub CI
 * variable/secret names, App Store Connect API (IAP metadata, CPP, analytics
 * report requests, TestFlight groups), Google Play androidpublisher v3
 * (/oneTimeProducts — never deprecated /inappproducts), Play Games Services
 * achievements, PostHog 30-day HogQL event counts, and optional browser-only
 * dashboard states.
 *
 * Never mutates live services and never prints secret values.
 *
 * Usage:
 *   bun run service_check.ts GAMES.json [--markdown] [--json] [--offline]
 *
 * Optional env vars (missing creds degrade cleanly to SKIP):
 *   ASC_KEY_ID, ASC_ISSUER_ID, ASC_PRIVATE_KEY or ASC_PRIVATE_KEY_PATH
 *   GOOGLE_PLAY_ACCESS_TOKEN or GOOGLE_PLAY_SA_JSON (JSON string or file path)
 *   POSTHOG_PERSONAL_API_KEY, POSTHOG_HOST (fallback: POSTHOG_API_HOST; default: https://us.posthog.com)
 *
 * Exit: 0 no FAILs, 1 one or more FAILs, 2 bad input.
 */

import { existsSync, readFileSync } from "node:fs";

export type CheckStatus = "PASS" | "FAIL" | "SKIP" | "BROWSER";

export interface BrowserChecks {
  revenuecat?: "pass" | "fail" | "pending";
  admob?: "pass" | "fail" | "pending";
  meta?: "pass" | "fail" | "pending";
  appsflyer?: "pass" | "fail" | "pending";
  google_oauth_brand?: "pass" | "fail" | "pending";
}

export interface GameServiceSpec {
  name: string;
  repo?: string;
  domain?: string;
  homePath?: string;
  legalPaths?: string[];
  admobPublisherId?: string;
  bundleId?: string;
  packageName?: string;
  ascAppId?: string;
  ascCppName?: string;
  playGamesAppId?: string;
  posthogProjectId?: string;
  requiredPosthogEvents?: string[];
  requiredVars?: string[];
  requiredSecrets?: string[];
  browserChecks?: BrowserChecks;
}

export interface CheckCell {
  status: CheckStatus;
  detail: string;
}

export interface CheckRow {
  key: string;
  label: string;
  cells: Record<string, CheckCell>;
}

export interface ServiceCheckReport {
  games: string[];
  rows: CheckRow[];
  failures: Array<{ game: string; check: string; detail: string }>;
  pass: boolean;
}

export const DEFAULT_POSTHOG_EVENTS = [
  "install_attribution_received",
  "first_play",
  "ad_revenue",
  "ad_load_failed",
  "purchase",
  "app_downloads_total_reported",
];

const DEFAULT_LEGAL_PATHS = ["/privacy", "/terms", "/support"];
const BROWSER_KEYS: Array<{ key: keyof BrowserChecks; label: string }> = [
  { key: "revenuecat", label: "Browser: RevenueCat (icon, perms, RTDN)" },
  { key: "admob", label: "Browser: AdMob (store link, UMP langs)" },
  { key: "meta", label: "Browser: Meta (icon, hashes, store IDs)" },
  { key: "appsflyer", label: "Browser: AppsFlyer (Meta partner, SKAN)" },
  { key: "google_oauth_brand", label: "Browser: Google OAuth brand page" },
];

type FetchFn = (url: string | URL, init?: RequestInit) => Promise<Response>;
type GhListFn = (kind: "variable" | "secret", repo: string) => Promise<string[] | null>;

export interface CheckerDeps {
  fetchFn?: FetchFn;
  ghListFn?: GhListFn;
  env?: Record<string, string | undefined>;
  offline?: boolean;
}

export function extractVisibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<canvas[\s\S]*?<\/canvas>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function base64Url(input: string | Uint8Array): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, "")
    .replace(/-----END [A-Z0-9 ]+-----/g, "")
    .replace(/\s+/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

async function createAscJwt(keyId: string, issuerId: string, privateKeyPem: string): Promise<string> {
  const header = base64Url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64Url(
    JSON.stringify({
      iss: issuerId,
      iat: now,
      exp: now + 600,
      aud: "appstoreconnect-v1",
    }),
  );
  const data = new TextEncoder().encode(`${header}.${payload}`);
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(privateKeyPem),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cryptoKey, data),
  );
  return `${header}.${payload}.${base64Url(sig)}`;
}

async function createGoogleAccessToken(
  saJsonRaw: string,
  fetchFn: FetchFn,
): Promise<string> {
  const raw = existsSync(saJsonRaw) ? readFileSync(saJsonRaw, "utf8") : saJsonRaw;
  const sa = JSON.parse(raw) as {
    client_email: string;
    private_key: string;
    token_uri?: string;
  };
  const tokenUri = sa.token_uri ?? "https://oauth2.googleapis.com/token";
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    }),
  );
  const data = new TextEncoder().encode(`${header}.${payload}`);
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cryptoKey, data));
  const assertion = `${header}.${payload}.${base64Url(sig)}`;
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion,
  });
  const res = await fetchFn(tokenUri, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!res.ok) throw new Error(`Google token HTTP ${res.status}`);
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("Google token missing access_token");
  return json.access_token;
}

async function defaultGhList(kind: "variable" | "secret", repo: string): Promise<string[] | null> {
  const names = new Set<string>();
  let anyOk = false;
  const runList = async (args: string[]): Promise<string[] | null> => {
    try {
      const proc = Bun.spawn(args, { stdout: "pipe", stderr: "ignore" });
      if ((await proc.exited) !== 0) return null;
      const text = await new Response(proc.stdout).text();
      const parsed = JSON.parse(text) as Array<{ name: string }>;
      return parsed.map((row) => row.name);
    } catch {
      return null;
    }
  };

  const repoItems = await runList(["gh", kind, "list", "--repo", repo, "--json", "name"]);
  if (repoItems !== null) {
    anyOk = true;
    for (const n of repoItems) names.add(n);
  }

  // Also read GitHub Environment variables/secrets (gh api repos/<repo>/environments).
  try {
    const envProc = Bun.spawn(
      ["gh", "api", `repos/${repo}/environments`, "--jq", ".environments[].name"],
      { stdout: "pipe", stderr: "ignore" },
    );
    if ((await envProc.exited) === 0) {
      anyOk = true;
      const envText = (await new Response(envProc.stdout).text()).trim();
      const envNames = envText ? envText.split(/\r?\n/).filter(Boolean) : [];
      for (const envName of envNames) {
        const envItems = await runList([
          "gh",
          kind,
          "list",
          "--repo",
          repo,
          "--env",
          envName,
          "--json",
          "name",
        ]);
        if (envItems) {
          for (const n of envItems) names.add(n);
        }
      }
    }
  } catch {
    // Environments API unavailable; rely on repo-level result if any.
  }

  return anyOk ? [...names] : null;
}

function browserCell(val: "pass" | "fail" | "pending" | undefined): CheckCell {
  if (val === "pass") return { status: "PASS", detail: "verified in browser" };
  if (val === "fail") return { status: "FAIL", detail: "marked fail in browserChecks" };
  if (val === "pending") return { status: "BROWSER", detail: "pending browser audit" };
  return { status: "BROWSER", detail: "requires live browser check" };
}

function ensureRow(rows: CheckRow[], key: string, label: string): CheckRow {
  let row = rows.find((r) => r.key === key);
  if (!row) {
    row = { key, label, cells: {} };
    rows.push(row);
  }
  return row;
}

export async function runServiceChecks(
  games: GameServiceSpec[],
  deps: CheckerDeps = {},
): Promise<ServiceCheckReport> {
  const fetchFn = deps.fetchFn ?? fetch;
  const ghListFn = deps.ghListFn ?? defaultGhList;
  const env = deps.env ?? process.env;
  const offline = deps.offline ?? false;

  const rows: CheckRow[] = [];

  // Pre-resolve optional credentials (never logged or echoed).
  let ascToken: string | null = null;
  if (!offline && env.ASC_KEY_ID && env.ASC_ISSUER_ID && (env.ASC_PRIVATE_KEY || env.ASC_PRIVATE_KEY_PATH)) {
    try {
      const pem = env.ASC_PRIVATE_KEY ?? readFileSync(env.ASC_PRIVATE_KEY_PATH!, "utf8");
      ascToken = await createAscJwt(env.ASC_KEY_ID, env.ASC_ISSUER_ID, pem);
    } catch {
      ascToken = null;
    }
  }

  let playToken: string | null = null;
  if (!offline && env.GOOGLE_PLAY_ACCESS_TOKEN) {
    playToken = env.GOOGLE_PLAY_ACCESS_TOKEN;
  } else if (!offline && env.GOOGLE_PLAY_SA_JSON) {
    try {
      playToken = await createGoogleAccessToken(env.GOOGLE_PLAY_SA_JSON, fetchFn);
    } catch {
      playToken = null;
    }
  }

  const posthogKey = !offline ? env.POSTHOG_PERSONAL_API_KEY ?? null : null;
  const posthogHost = (env.POSTHOG_HOST ?? env.POSTHOG_API_HOST ?? "https://us.posthog.com").replace(/\/+$/, "");

  for (const game of games) {
    const baseUrl = game.domain
      ? /^https?:\/\//i.test(game.domain)
        ? game.domain.replace(/\/+$/, "")
        : `https://${game.domain.replace(/\/+$/, "")}`
      : null;

    // 1. Web homepage visible text (requires >= 80 chars prose AND app name; supports homePath)
    const homeRow = ensureRow(rows, "web_homepage", "Web: homepage visible text");
    if (offline) {
      homeRow.cells[game.name] = { status: "SKIP", detail: "offline" };
    } else if (!baseUrl) {
      homeRow.cells[game.name] = { status: "SKIP", detail: "no domain" };
    } else {
      const homeSuffix = game.homePath
        ? game.homePath.startsWith("/")
          ? game.homePath
          : `/${game.homePath}`
        : "";
      const targetUrl = `${baseUrl}${homeSuffix}`;
      try {
        const res = await fetchFn(targetUrl);
        if (!res.ok) {
          homeRow.cells[game.name] = { status: "FAIL", detail: `${homeSuffix || "/"} HTTP ${res.status}` };
        } else {
          const visible = extractVisibleText(await res.text());
          const hasName = visible.toLowerCase().includes(game.name.toLowerCase());
          const hasProse = visible.length >= 80;
          homeRow.cells[game.name] =
            hasName && hasProse
              ? { status: "PASS", detail: `${visible.length} chars visible${homeSuffix ? ` (${homeSuffix})` : ""}` }
              : {
                  status: "FAIL",
                  detail: `needs >=80 chars + '${game.name}' (${visible.length} chars, name=${hasName})`,
                };
        }
      } catch (e) {
        homeRow.cells[game.name] = { status: "FAIL", detail: `fetch error: ${String(e)}` };
      }
    }

    // 2. Legal pages (tries both <path> and <path>.html before failing)
    const legalRow = ensureRow(rows, "web_legal", "Web: privacy/terms/support");
    if (offline) {
      legalRow.cells[game.name] = { status: "SKIP", detail: "offline" };
    } else if (!baseUrl) {
      legalRow.cells[game.name] = { status: "SKIP", detail: "no domain" };
    } else {
      const paths = game.legalPaths ?? DEFAULT_LEGAL_PATHS;
      const bad: string[] = [];
      for (const p of paths) {
        const norm = p.startsWith("/") ? p : `/${p}`;
        let ok = false;
        let lastStatus = "err";
        const candidates = norm.endsWith(".html") ? [norm] : [norm, `${norm}.html`];
        for (const cand of candidates) {
          try {
            const res = await fetchFn(`${baseUrl}${cand}`);
            if (res.ok) {
              ok = true;
              break;
            }
            lastStatus = String(res.status);
          } catch {
            lastStatus = "err";
          }
        }
        if (!ok) bad.push(`${norm}(${lastStatus})`);
      }
      legalRow.cells[game.name] =
        bad.length === 0
          ? { status: "PASS", detail: `${paths.length}/${paths.length} HTTP 200` }
          : { status: "FAIL", detail: `bad: ${bad.join(", ")}` };
    }

    // 3. app-ads.txt
    const adsTxtRow = ensureRow(rows, "web_app_ads", "Web: app-ads.txt match");
    if (offline) {
      adsTxtRow.cells[game.name] = { status: "SKIP", detail: "offline" };
    } else if (!baseUrl) {
      adsTxtRow.cells[game.name] = { status: "SKIP", detail: "no domain" };
    } else {
      try {
        const res = await fetchFn(`${baseUrl}/app-ads.txt`);
        if (!res.ok) {
          adsTxtRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const body = await res.text();
          const pub = game.admobPublisherId?.trim();
          if (!pub) {
            adsTxtRow.cells[game.name] =
              body.trim().length > 0
                ? { status: "PASS", detail: "present (no admobPublisherId to match)" }
                : { status: "FAIL", detail: "empty app-ads.txt" };
          } else {
            const matched = body.includes(pub);
            adsTxtRow.cells[game.name] = matched
              ? { status: "PASS", detail: `matches ${pub}` }
              : { status: "FAIL", detail: `missing ${pub}` };
          }
        }
      } catch (e) {
        adsTxtRow.cells[game.name] = { status: "FAIL", detail: `fetch error: ${String(e)}` };
      }
    }

    // 4. GitHub CI variables & secrets (names only)
    const ghRow = ensureRow(rows, "gh_env", "GitHub: CI vars & secrets");
    if (offline) {
      ghRow.cells[game.name] = { status: "SKIP", detail: "offline" };
    } else if (!game.repo) {
      ghRow.cells[game.name] = { status: "SKIP", detail: "no repo" };
    } else if (!game.requiredVars?.length && !game.requiredSecrets?.length) {
      const vars = await ghListFn("variable", game.repo);
      const secrets = await ghListFn("secret", game.repo);
      ghRow.cells[game.name] =
        vars && secrets
          ? { status: "PASS", detail: `${vars.length} vars, ${secrets.length} secrets` }
          : { status: "SKIP", detail: "gh auth/repo unavailable" };
    } else {
      const vars = game.requiredVars?.length ? await ghListFn("variable", game.repo) : [];
      const secrets = game.requiredSecrets?.length ? await ghListFn("secret", game.repo) : [];
      if (vars === null || secrets === null) {
        ghRow.cells[game.name] = { status: "SKIP", detail: "gh auth/repo unavailable" };
      } else {
        const varSet = new Set(vars);
        const secretSet = new Set(secrets);
        const missingVars = (game.requiredVars ?? []).filter((v) => !varSet.has(v));
        const missingSecrets = (game.requiredSecrets ?? []).filter((s) => !secretSet.has(s));
        const missing = [
          ...missingVars.map((v) => `var:${v}`),
          ...missingSecrets.map((s) => `secret:${s}`),
        ];
        ghRow.cells[game.name] =
          missing.length === 0
            ? { status: "PASS", detail: "all required names present" }
            : { status: "FAIL", detail: `missing ${missing.join(", ")}` };
      }
    }

    // 5. App Store Connect API
    const ascVerRow = ensureRow(rows, "asc_version", "ASC: version state & build");
    const ascIapRow = ensureRow(rows, "asc_iap", "ASC: IAP metadata ready");
    const ascCppRow = ensureRow(rows, "asc_cpp", "ASC: CPP meta-ios");
    const ascRepRow = ensureRow(rows, "asc_reports", "ASC: analyticsReportRequests ONGOING");
    const ascBetaRow = ensureRow(rows, "asc_beta", "ASC: TestFlight betaGroups");
    if (!game.ascAppId) {
      for (const r of [ascVerRow, ascIapRow, ascCppRow, ascRepRow, ascBetaRow]) {
        r.cells[game.name] = { status: "SKIP", detail: "no ascAppId" };
      }
    } else if (!ascToken) {
      for (const r of [ascVerRow, ascIapRow, ascCppRow, ascRepRow, ascBetaRow]) {
        r.cells[game.name] = { status: "SKIP", detail: offline ? "offline" : "no ASC creds" };
      }
    } else {
      const headers = { Authorization: `Bearer ${ascToken}` };
      // App Store version state & attached build
      try {
        const res = await fetchFn(
          `https://api.appstoreconnect.apple.com/v1/apps/${game.ascAppId}/appStoreVersions?include=build&limit=5`,
          { headers },
        );
        if (!res.ok) {
          ascVerRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as {
            data?: Array<{
              attributes?: { versionString?: string; appStoreState?: string };
              relationships?: { build?: { data?: { id?: string } | null } };
            }>;
            included?: Array<{ id?: string; type?: string; attributes?: { version?: string } }>;
          };
          const versions = json.data ?? [];
          if (versions.length === 0) {
            ascVerRow.cells[game.name] = { status: "FAIL", detail: "0 versions" };
          } else {
            const buildsById = new Map<string, string>();
            for (const inc of json.included ?? []) {
              if (inc.type === "builds" && inc.id) {
                buildsById.set(inc.id, inc.attributes?.version ?? inc.id);
              }
            }
            const top = versions[0]!;
            const bId = top.relationships?.build?.data?.id;
            const buildLabel = bId ? `build ${buildsById.get(bId) ?? bId}` : "no build";
            ascVerRow.cells[game.name] = {
              status: "PASS",
              detail: `${top.attributes?.versionString ?? "?"} ${top.attributes?.appStoreState ?? "?"} (${buildLabel})`,
            };
          }
        }
      } catch (e) {
        ascVerRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }

      // IAPs
      try {
        const res = await fetchFn(
          `https://api.appstoreconnect.apple.com/v1/apps/${game.ascAppId}/inAppPurchasesV2`,
          { headers },
        );
        if (!res.ok) {
          ascIapRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as {
            data?: Array<{ attributes?: { productId?: string; state?: string } }>;
          };
          const items = json.data ?? [];
          const missingMeta = items
            .filter((i) => i.attributes?.state === "MISSING_METADATA")
            .map((i) => i.attributes?.productId ?? "unknown");
          ascIapRow.cells[game.name] =
            missingMeta.length > 0
              ? { status: "FAIL", detail: `MISSING_METADATA: ${missingMeta.join(", ")}` }
              : { status: "PASS", detail: `${items.length} IAPs checked` };
        }
      } catch (e) {
        ascIapRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }

      // Custom Product Pages (deep check: version state, promotionalText, screenshot counts)
      try {
        const target = game.ascCppName ?? "meta-ios";
        const res = await fetchFn(
          `https://api.appstoreconnect.apple.com/v1/apps/${game.ascAppId}/appCustomProductPages`,
          { headers },
        );
        if (!res.ok) {
          ascCppRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as {
            data?: Array<{ id?: string; attributes?: { name?: string } }>;
          };
          const cpp = (json.data ?? []).find((i) => i.attributes?.name === target);
          if (!cpp?.id) {
            ascCppRow.cells[game.name] = { status: "FAIL", detail: `missing CPP '${target}'` };
          } else {
            const verRes = await fetchFn(
              `https://api.appstoreconnect.apple.com/v1/appCustomProductPages/${cpp.id}/appCustomProductPageVersions?include=appCustomProductPageLocalizations`,
              { headers },
            );
            if (!verRes.ok) {
              ascCppRow.cells[game.name] = { status: "FAIL", detail: `versions HTTP ${verRes.status}` };
            } else {
              const verJson = (await verRes.json()) as {
                data?: Array<{ id?: string; attributes?: { state?: string } }>;
                included?: Array<{
                  id?: string;
                  type?: string;
                  attributes?: { locale?: string; promotionalText?: string | null };
                }>;
              };
              const versions = verJson.data ?? [];
              const latestState = versions[0]?.attributes?.state ?? "UNKNOWN";
              const locs = (verJson.included ?? []).filter(
                (i) => i.type === "appCustomProductPageLocalizations" && i.id,
              );
              const emptyPromo = locs.filter(
                (l) => !(l.attributes?.promotionalText ?? "").trim(),
              );
              let totalShots = 0;
              for (const loc of locs) {
                const ssRes = await fetchFn(
                  `https://api.appstoreconnect.apple.com/v1/appCustomProductPageLocalizations/${loc.id}/appScreenshotSets?include=appScreenshots`,
                  { headers },
                );
                if (ssRes.ok) {
                  const ssJson = (await ssRes.json()) as {
                    included?: Array<{ type?: string }>;
                  };
                  totalShots += (ssJson.included ?? []).filter(
                    (i) => i.type === "appScreenshots",
                  ).length;
                }
              }
              const detail = `${latestState}, ${locs.length} loc(s), ${emptyPromo.length} empty promo, ${totalShots} shot(s)`;
              ascCppRow.cells[game.name] =
                versions.length > 0 && locs.length > 0 && emptyPromo.length === 0 && totalShots > 0
                  ? { status: "PASS", detail }
                  : { status: "FAIL", detail };
            }
          }
        }
      } catch (e) {
        ascCppRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }

      // Analytics Report Requests
      try {
        const res = await fetchFn(
          `https://api.appstoreconnect.apple.com/v1/apps/${game.ascAppId}/analyticsReportRequests`,
          { headers },
        );
        if (!res.ok) {
          ascRepRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as {
            data?: Array<{ attributes?: { accessType?: string } }>;
          };
          const types = new Set((json.data ?? []).map((i) => i.attributes?.accessType ?? ""));
          ascRepRow.cells[game.name] = types.has("ONGOING")
            ? { status: "PASS", detail: `types: ${[...types].filter(Boolean).join("+")}` }
            : { status: "FAIL", detail: "missing ONGOING report request" };
        }
      } catch (e) {
        ascRepRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }

      // Beta groups
      try {
        const res = await fetchFn(
          `https://api.appstoreconnect.apple.com/v1/apps/${game.ascAppId}/betaGroups`,
          { headers },
        );
        if (!res.ok) {
          ascBetaRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as { data?: unknown[] };
          const count = json.data?.length ?? 0;
          ascBetaRow.cells[game.name] =
            count > 0
              ? { status: "PASS", detail: `${count} betaGroup(s)` }
              : { status: "FAIL", detail: "0 betaGroups" };
        }
      } catch (e) {
        ascBetaRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }
    }

    // 6. Google Play /oneTimeProducts (never legacy /inappproducts) + read-only tracks & listing images
    const playOtpRow = ensureRow(rows, "play_otp", "Play: /oneTimeProducts");
    const playTracksRow = ensureRow(rows, "play_tracks", "Play: tracks & versionCodes");
    const playImgsRow = ensureRow(rows, "play_images", "Play: listing images");
    if (!game.packageName) {
      for (const r of [playOtpRow, playTracksRow, playImgsRow]) {
        r.cells[game.name] = { status: "SKIP", detail: "no packageName" };
      }
    } else if (!playToken) {
      for (const r of [playOtpRow, playTracksRow, playImgsRow]) {
        r.cells[game.name] = {
          status: "SKIP",
          detail: offline ? "offline" : "no Play creds",
        };
      }
    } else {
      const pkg = encodeURIComponent(game.packageName);
      const authHeaders = { Authorization: `Bearer ${playToken}` };
      try {
        const res = await fetchFn(
          `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/oneTimeProducts`,
          { headers: authHeaders },
        );
        if (!res.ok) {
          playOtpRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as { oneTimeProducts?: unknown[] };
          const count = json.oneTimeProducts?.length ?? 0;
          playOtpRow.cells[game.name] =
            count > 0
              ? { status: "PASS", detail: `${count} oneTimeProduct(s)` }
              : { status: "FAIL", detail: "0 oneTimeProducts" };
        }
      } catch (e) {
        playOtpRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }

      // Open temporary edit solely to read tracks & listing image counts; always DELETE in finally.
      let editId: string | null = null;
      try {
        const editRes = await fetchFn(
          `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/edits`,
          { method: "POST", headers: authHeaders },
        );
        if (!editRes.ok) {
          playTracksRow.cells[game.name] = { status: "FAIL", detail: `edits HTTP ${editRes.status}` };
          playImgsRow.cells[game.name] = { status: "FAIL", detail: `edits HTTP ${editRes.status}` };
        } else {
          const editJson = (await editRes.json()) as { id?: string };
          editId = editJson.id ?? null;
          if (!editId) {
            playTracksRow.cells[game.name] = { status: "FAIL", detail: "missing edit id" };
            playImgsRow.cells[game.name] = { status: "FAIL", detail: "missing edit id" };
          } else {
            // Tracks
            const trRes = await fetchFn(
              `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/edits/${editId}/tracks`,
              { headers: authHeaders },
            );
            if (!trRes.ok) {
              playTracksRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${trRes.status}` };
            } else {
              const trJson = (await trRes.json()) as {
                tracks?: Array<{
                  track?: string;
                  releases?: Array<{ versionCodes?: string[]; status?: string }>;
                }>;
              };
              const parts: string[] = [];
              for (const t of trJson.tracks ?? []) {
                const codes = (t.releases ?? []).flatMap((r) => r.versionCodes ?? []);
                if (codes.length > 0) parts.push(`${t.track ?? "?"}:[${codes.join(",")}]`);
              }
              playTracksRow.cells[game.name] =
                parts.length > 0
                  ? { status: "PASS", detail: parts.join(", ") }
                  : { status: "FAIL", detail: "no releases with versionCodes" };
            }

            // Listing image counts (default/first locale)
            const listRes = await fetchFn(
              `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/edits/${editId}/listings`,
              { headers: authHeaders },
            );
            if (!listRes.ok) {
              playImgsRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${listRes.status}` };
            } else {
              const listJson = (await listRes.json()) as {
                listings?: Array<{ language?: string }>;
              };
              const lang = listJson.listings?.[0]?.language;
              if (!lang) {
                playImgsRow.cells[game.name] = { status: "FAIL", detail: "0 listings" };
              } else {
                const imageTypes = [
                  "phoneScreenshots",
                  "sevenInchScreenshots",
                  "tenInchScreenshots",
                  "tvScreenshots",
                  "tvBanner",
                  "featureGraphic",
                  "icon",
                ];
                const counts: string[] = [];
                let total = 0;
                for (const imageType of imageTypes) {
                  const imRes = await fetchFn(
                    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/edits/${editId}/listings/${encodeURIComponent(lang)}/${imageType}`,
                    { headers: authHeaders },
                  );
                  if (imRes.ok) {
                    const imJson = (await imRes.json()) as { images?: unknown[] };
                    const n = imJson.images?.length ?? 0;
                    if (n > 0) {
                      counts.push(`${imageType}:${n}`);
                      total += n;
                    }
                  }
                }
                playImgsRow.cells[game.name] =
                  total > 0
                    ? { status: "PASS", detail: `${lang} ${counts.join(", ")}` }
                    : { status: "FAIL", detail: `${lang} 0 images` };
              }
            }
          }
        }
      } catch (e) {
        playTracksRow.cells[game.name] = { status: "FAIL", detail: String(e) };
        playImgsRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      } finally {
        if (editId) {
          try {
            await fetchFn(
              `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/edits/${editId}`,
              { method: "DELETE", headers: authHeaders },
            );
          } catch {
            // Best-effort cleanup of temporary read-only edit.
          }
        }
      }
    }

    // 7. Play Games Services achievements (gamesconfiguration)
    const pgsRow = ensureRow(rows, "play_games", "Play Games: achievements");
    if (!game.playGamesAppId) {
      pgsRow.cells[game.name] = { status: "SKIP", detail: "no playGamesAppId" };
    } else if (!playToken) {
      pgsRow.cells[game.name] = { status: "SKIP", detail: offline ? "offline" : "no Play creds" };
    } else {
      try {
        const res = await fetchFn(
          `https://gamesconfiguration.googleapis.com/games/v1configuration/applications/${encodeURIComponent(game.playGamesAppId)}/achievements`,
          { headers: { Authorization: `Bearer ${playToken}` } },
        );
        if (!res.ok) {
          pgsRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as { items?: unknown[] };
          const count = json.items?.length ?? 0;
          pgsRow.cells[game.name] = { status: "PASS", detail: `${count} achievement(s)` };
        }
      } catch (e) {
        pgsRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }
    }

    // 8. PostHog 30-day live event proof (HogQL SQL)
    const phRow = ensureRow(rows, "posthog_events", "PostHog: 30d live events");
    if (!game.posthogProjectId) {
      phRow.cells[game.name] = { status: "SKIP", detail: "no posthogProjectId" };
    } else if (!posthogKey) {
      phRow.cells[game.name] = {
        status: "SKIP",
        detail: offline ? "offline" : "no POSTHOG_PERSONAL_API_KEY",
      };
    } else {
      const reqEvents = game.requiredPosthogEvents ?? DEFAULT_POSTHOG_EVENTS;
      const inList = reqEvents.map((ev) => `'${ev.replace(/'/g, "")}'`).join(", ");
      const query = `SELECT event, count() AS cnt FROM events WHERE timestamp >= now() - INTERVAL 30 DAY AND event IN (${inList}) GROUP BY event`;
      try {
        const res = await fetchFn(
          `${posthogHost}/api/projects/${encodeURIComponent(game.posthogProjectId)}/query/`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${posthogKey}`,
              "content-type": "application/json",
            },
            body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
          },
        );
        if (!res.ok) {
          phRow.cells[game.name] = { status: "FAIL", detail: `HTTP ${res.status}` };
        } else {
          const json = (await res.json()) as { results?: Array<[string, number]> };
          const counts = new Map<string, number>();
          for (const row of json.results ?? []) {
            if (typeof row[0] === "string") counts.set(row[0], Number(row[1] ?? 0));
          }
          const missing = reqEvents.filter((ev) => (counts.get(ev) ?? 0) === 0);
          phRow.cells[game.name] =
            missing.length === 0
              ? { status: "PASS", detail: `${reqEvents.length}/${reqEvents.length} events seen` }
              : { status: "FAIL", detail: `0 in 30d: ${missing.join(", ")}` };
        }
      } catch (e) {
        phRow.cells[game.name] = { status: "FAIL", detail: String(e) };
      }
    }

    // 9. Browser-only rows
    for (const b of BROWSER_KEYS) {
      const row = ensureRow(rows, `browser_${b.key}`, b.label);
      row.cells[game.name] = browserCell(game.browserChecks?.[b.key]);
    }
  }

  const failures: ServiceCheckReport["failures"] = [];
  for (const row of rows) {
    for (const game of games) {
      const cell = row.cells[game.name];
      if (cell?.status === "FAIL") {
        failures.push({ game: game.name, check: row.label, detail: cell.detail });
      }
    }
  }

  return {
    games: games.map((g) => g.name),
    rows,
    failures,
    pass: failures.length === 0,
  };
}

export function formatMarkdownTable(report: ServiceCheckReport): string {
  const header = ["Check", ...report.games];
  const sep = header.map(() => "---");
  const lines = [`| ${header.join(" | ")} |`, `| ${sep.join(" | ")} |`];
  for (const row of report.rows) {
    const vals = report.games.map((g) => {
      const c = row.cells[g];
      if (!c) return "SKIP";
      return c.detail ? `${c.status} (${c.detail})` : c.status;
    });
    lines.push(`| ${row.label} | ${vals.join(" | ")} |`);
  }
  return lines.join("\n");
}

function formatPlainTable(report: ServiceCheckReport): string {
  const cols = ["Check", ...report.games];
  const data = report.rows.map((row) => [
    row.label,
    ...report.games.map((g) => row.cells[g]?.status ?? "SKIP"),
  ]);
  const widths = cols.map((c, idx) =>
    Math.max(c.length, ...data.map((r) => (r[idx] ?? "").length)),
  );
  const pad = (s: string, w: number) => s + " ".repeat(Math.max(0, w - s.length));
  const lines = [
    cols.map((c, i) => pad(c, widths[i]!)).join(" | "),
    widths.map((w) => "-".repeat(w)).join("-+-"),
    ...data.map((r) => r.map((v, i) => pad(v, widths[i]!)).join(" | ")),
  ];
  if (report.failures.length > 0) {
    lines.push("", "Failures:");
    for (const f of report.failures) {
      lines.push(`  - [${f.game}] ${f.check}: ${f.detail}`);
    }
  }
  return lines.join("\n");
}

function parseCli(argv: string[]): {
  file: string;
  json: boolean;
  markdown: boolean;
  offline: boolean;
} {
  let file: string | null = null;
  let json = false;
  let markdown = false;
  let offline = false;
  for (const arg of argv) {
    if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: bun run service_check.ts GAMES.json [--markdown] [--json] [--offline]\n" +
          "Read-only audit across N games. Env: ASC_KEY_ID, ASC_ISSUER_ID, ASC_PRIVATE_KEY(_PATH),\n" +
          "GOOGLE_PLAY_ACCESS_TOKEN or GOOGLE_PLAY_SA_JSON, POSTHOG_PERSONAL_API_KEY, POSTHOG_HOST.",
      );
      process.exit(0);
    } else if (arg === "--json") json = true;
    else if (arg === "--markdown") markdown = true;
    else if (arg === "--offline") offline = true;
    else if (arg.startsWith("-")) {
      console.error(`Unknown flag: ${arg}`);
      process.exit(2);
    } else if (!file) file = arg;
    else {
      console.error(`Unexpected argument: ${arg}`);
      process.exit(2);
    }
  }
  if (!file || !existsSync(file)) {
    console.error("Missing or nonexistent GAMES.json file. Run with --help for usage.");
    process.exit(2);
  }
  return { file, json, markdown, offline };
}

if (import.meta.main) {
  const { file, json, markdown, offline } = parseCli(process.argv.slice(2));
  let parsed: { games?: GameServiceSpec[] };
  try {
    parsed = JSON.parse(readFileSync(file, "utf8")) as { games?: GameServiceSpec[] };
  } catch (e) {
    console.error(`Invalid JSON in ${file}: ${String(e)}`);
    process.exit(2);
  }
  if (!Array.isArray(parsed.games) || parsed.games.length === 0) {
    console.error("GAMES.json must contain a non-empty 'games' array.");
    process.exit(2);
  }
  const report = await runServiceChecks(parsed.games, { offline });
  if (json) console.log(JSON.stringify(report, null, 2));
  else if (markdown) console.log(formatMarkdownTable(report));
  else console.log(formatPlainTable(report));
  process.exit(report.pass ? 0 : 1);
}
