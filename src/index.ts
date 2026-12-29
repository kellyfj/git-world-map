import { buildDemoResponse } from "./demo";
import { GitHubRestFetcher, isValidRepoName } from "./fetchers/github";
import type { FetchContext, RepoContributionFetcher } from "./fetchers/interface";
import { geocodeLocation, type GeoCacheMap } from "./geocode";
import type {
  ContributionsResponse,
  ContributorRecord,
  Env,
  LocationCluster,
  ProfileCacheEntry,
  RateLimitInfo,
  RepoSummary,
} from "./types";

const REPO_COLORS = ["#38bdf8", "#fb923c", "#a78bfa", "#34d399", "#f472b6"];
const MAX_REPOS = 5;
const SNAPSHOT_TTL_SEC = 15 * 60; // 15 minutes
const REFRESH_COOLDOWN_MS = 20 * 1000; // 20 seconds
const MAX_PROFILE_FETCHES_PER_REQ = 12; // Stays safely under CF Free tier 50-subrequest limit
const MAX_NOMINATIM_PER_REQ = 3; // Polite to OSM Nominatim & subrequest cap

// Packed into single KV entries so lookups cost 1 subrequest instead of 1-per-user.
// For high-scale production workloads, migrate these maps to Cloudflare D1 (SQLite).
const PROFILE_CACHE_KEY = "profiles:v1";
const GEO_CACHE_KEY = "geo:v1";

// In-memory fallback when KV isn't configured or during ephemeral isolate reuse.
let memProfiles: Record<string, ProfileCacheEntry> = {};
let memGeo: GeoCacheMap = {};
const memSnapshots = new Map<string, ContributionsResponse>();

const fetcher: RepoContributionFetcher = new GitHubRestFetcher();

function jsonResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": status === 200 ? "public, max-age=30" : "no-store",
      ...extraHeaders,
    },
  });
}

async function readKvJson<T>(env: Env, key: string, fallback: T): Promise<T> {
  if (!env.CACHE) return fallback;
  try {
    const value = await env.CACHE.get<T>(key, "json");
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

async function writeKvJson(
  env: Env,
  key: string,
  value: unknown,
  expirationTtl?: number
): Promise<void> {
  if (!env.CACHE) return;
  try {
    await env.CACHE.put(
      key,
      JSON.stringify(value),
      expirationTtl ? { expirationTtl } : undefined
    );
  } catch {
    // Non-fatal: continue serving response even if KV write fails (e.g. placeholder local ID).
  }
}

function parseRepoList(url: URL): string[] {
  const raw = url.searchParams.get("repos") || url.searchParams.get("repo") || "";
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/\/+$/, "");
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function parseDays(url: URL): number {
  const raw = Number.parseInt(url.searchParams.get("days") || "7", 10);
  if (!Number.isFinite(raw)) return 7;
  return Math.min(30, Math.max(1, raw));
}

function clusterByLocation(contributors: ContributorRecord[]): LocationCluster[] {
  const map = new Map<string, LocationCluster>();

  for (const c of contributors) {
    if (c.lat === null || c.lon === null || !c.locationLabel) continue;
    // Bucket nearby coordinates (~1km) so the same city aggregates cleanly.
    const key = `${c.lat.toFixed(2)},${c.lon.toFixed(2)}`;
    let cluster = map.get(key);
    if (!cluster) {
      cluster = {
        key,
        label: c.locationLabel,
        lat: c.lat,
        lon: c.lon,
        commitCount: 0,
        contributorCount: 0,
        latestCommitAt: c.latestCommitAt,
        primaryRepo: c.repos[0] || "",
        repos: [],
        contributors: [],
      };
      map.set(key, cluster);
    }

    cluster.commitCount += c.commitCount;
    cluster.contributorCount += 1;
    if (c.latestCommitAt >= cluster.latestCommitAt) {
      cluster.latestCommitAt = c.latestCommitAt;
      cluster.primaryRepo = c.repos[0] || cluster.primaryRepo;
    }
    for (const r of c.repos) {
      if (!cluster.repos.includes(r)) cluster.repos.push(r);
    }
    cluster.contributors.push(c);
  }

  for (const cluster of map.values()) {
    cluster.contributors.sort((a, b) => b.commitCount - a.commitCount);
  }

  return Array.from(map.values()).sort((a, b) => b.commitCount - a.commitCount);
}

async function handleContributions(request: Request, env: Env, url: URL): Promise<Response> {
  const repos = parseRepoList(url);
  if (repos.length === 0) {
    return jsonResponse(
      { error: "Provide at least one public GitHub repo via ?repos=owner/name" },
      400
    );
  }
  if (repos.length > MAX_REPOS) {
    return jsonResponse({ error: `Up to ${MAX_REPOS} repositories can be plotted at once.` }, 400);
  }
  for (const repo of repos) {
    if (!isValidRepoName(repo)) {
      return jsonResponse(
        { error: `Invalid repository name "${repo}". Use the format owner/repo.` },
        400
      );
    }
  }

  const days = parseDays(url);
  const refresh = url.searchParams.get("refresh") === "1";
  const snapshotKey = `snapshot:v2:${days}:${repos.map((r) => r.toLowerCase()).sort().join(",")}`;

  const cachedSnapshot =
    (await readKvJson<ContributionsResponse | null>(env, snapshotKey, null)) ??
    memSnapshots.get(snapshotKey) ??
    null;

  if (cachedSnapshot) {
    const ageMs = Date.now() - Date.parse(cachedSnapshot.generatedAt);
    const hasPending =
      cachedSnapshot.stats.pendingProfiles > 0 || cachedSnapshot.stats.pendingGeocodes > 0;
    const withinNormalTtl = ageMs < SNAPSHOT_TTL_SEC * 1000;
    const withinCooldown = ageMs < REFRESH_COOLDOWN_MS;
    if ((!refresh && withinNormalTtl) || (refresh && withinCooldown && !hasPending)) {
      return jsonResponse({ ...cachedSnapshot, cached: true });
    }
  }

  const now = new Date();
  const since = new Date(now.getTime() - days * 86400 * 1000);
  const sinceIso = since.toISOString();
  const untilIso = now.toISOString();

  const profileCache = await readKvJson<Record<string, ProfileCacheEntry>>(
    env,
    PROFILE_CACHE_KEY,
    memProfiles
  );
  const geoCache = await readKvJson<GeoCacheMap>(env, GEO_CACHE_KEY, memGeo);

  const rateLimit: RateLimitInfo = {
    remaining: null,
    limit: null,
    resetAt: null,
    hasToken: Boolean(env.GITHUB_TOKEN),
  };

  const ctx: FetchContext = {
    env,
    days,
    sinceIso,
    untilIso,
    profileCache,
    profileCacheDirty: false,
    remainingProfileFetches: MAX_PROFILE_FETCHES_PER_REQ,
    pendingProfiles: 0,
    rateLimit,
  };

  // Sequential per-repo keeps rateLimit tracking accurate and stays gentle on subrequests.
  const repoSummaries: RepoSummary[] = [];
  const mergedContributors = new Map<string, ContributorRecord>();
  const allRecentCommits: ContributionsResponse["recentCommits"] = [];

  for (let i = 0; i < repos.length; i += 1) {
    const repo = repos[i];
    const color = REPO_COLORS[i % REPO_COLORS.length];
    const result = await fetcher.fetchRepo(repo, color, ctx);

    repoSummaries.push({
      name: result.name,
      color: result.color,
      commitCount: result.commitCount,
      contributorCount: result.contributorCount,
      url: result.url,
      truncated: result.truncated,
      ...(result.error ? { error: result.error } : {}),
    });

    for (const c of result.contributors) {
      const existing = mergedContributors.get(c.key);
      if (!existing) {
        mergedContributors.set(c.key, {
          ...c,
          locationLabel: null,
          lat: null,
          lon: null,
          geocodeSource: null,
          repos: [...c.repos],
          latestCommits: [...c.latestCommits],
        });
      } else {
        existing.commitCount += c.commitCount;
        if (c.latestCommitAt > existing.latestCommitAt) {
          existing.latestCommitAt = c.latestCommitAt;
        }
        if (!existing.locationRaw && c.locationRaw) existing.locationRaw = c.locationRaw;
        if (!existing.avatarUrl && c.avatarUrl) existing.avatarUrl = c.avatarUrl;
        for (const r of c.repos) {
          if (!existing.repos.includes(r)) existing.repos.push(r);
        }
        existing.latestCommits = [...existing.latestCommits, ...c.latestCommits]
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 8);
      }
    }

    allRecentCommits.push(
      ...result.recentCommits.map((item) => ({
        ...item,
        locationLabel: null,
        lat: null,
        lon: null,
      }))
    );
  }

  // If every single repo failed (e.g. rate limit or typo), return a helpful error status.
  const anySucceeded = repoSummaries.some((r) => !r.error);
  if (!anySucceeded) {
    const firstError = repoSummaries[0]?.error || "Failed to fetch repository data.";
    const status = firstError.toLowerCase().includes("rate limit")
      ? 429
      : firstError.toLowerCase().includes("not found")
        ? 404
        : 502;
    return jsonResponse({ error: firstError, repos: repoSummaries, rateLimit }, status);
  }

  // Geocode contributor locations (built-in instant table first, then bounded Nominatim).
  const contributors = Array.from(mergedContributors.values()).sort(
    (a, b) => b.commitCount - a.commitCount
  );
  const geoBudget = {
    remaining: MAX_NOMINATIM_PER_REQ,
    pending: 0,
    dirty: false,
  };

  for (const c of contributors) {
    if (!c.locationRaw) continue;
    const geo = await geocodeLocation(c.locationRaw, geoCache, geoBudget);
    if (geo) {
      c.locationLabel = geo.label;
      c.lat = geo.lat;
      c.lon = geo.lon;
      c.geocodeSource = geo.source;
    }
  }

  // Attach resolved coordinates to recent commit feed items for fly-to interactions.
  const byLogin = new Map<string, ContributorRecord>();
  const byName = new Map<string, ContributorRecord>();
  for (const c of contributors) {
    if (c.login) byLogin.set(c.login.toLowerCase(), c);
    byName.set(c.name.toLowerCase(), c);
  }
  for (const item of allRecentCommits) {
    const matched =
      (item.authorLogin ? byLogin.get(item.authorLogin.toLowerCase()) : null) ||
      byName.get(item.authorName.toLowerCase());
    if (matched) {
      item.locationLabel = matched.locationLabel;
      item.lat = matched.lat;
      item.lon = matched.lon;
    }
  }
  allRecentCommits.sort((a, b) => b.date.localeCompare(a.date));

  const locations = clusterByLocation(contributors);
  const mappedContributors = contributors.filter((c) => c.lat !== null).length;
  const mappedCommits = contributors
    .filter((c) => c.lat !== null)
    .reduce((sum, c) => sum + c.commitCount, 0);

  const response: ContributionsResponse = {
    demo: false,
    repos: repoSummaries,
    days,
    since: sinceIso,
    until: untilIso,
    generatedAt: now.toISOString(),
    cached: false,
    rateLimit,
    stats: {
      totalCommits: repoSummaries.reduce((sum, r) => sum + r.commitCount, 0),
      mappedCommits,
      totalContributors: contributors.length,
      mappedContributors,
      unlocatedContributors: contributors.length - mappedContributors,
      pendingProfiles: ctx.pendingProfiles,
      pendingGeocodes: geoBudget.pending,
      locationCount: locations.length,
    },
    locations,
    contributors,
    recentCommits: allRecentCommits.slice(0, 80),
  };

  // Persist caches (best-effort) — keep memory warm as well.
  memProfiles = profileCache;
  memGeo = geoCache;
  memSnapshots.set(snapshotKey, response);

  const writes: Promise<void>[] = [];
  if (ctx.profileCacheDirty) {
    writes.push(writeKvJson(env, PROFILE_CACHE_KEY, profileCache));
  }
  if (geoBudget.dirty) {
    writes.push(writeKvJson(env, GEO_CACHE_KEY, geoCache));
  }
  // Cache complete snapshots for 15 min; partial snapshots for 2 min so refreshes pick up more.
  const snapshotTtl =
    response.stats.pendingProfiles > 0 || response.stats.pendingGeocodes > 0
      ? 120
      : SNAPSHOT_TTL_SEC;
  writes.push(writeKvJson(env, snapshotKey, response, snapshotTtl));
  await Promise.all(writes);

  return jsonResponse(response);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method !== "GET" && url.pathname.startsWith("/api/")) {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    if (url.pathname === "/api/health") {
      return jsonResponse({
        ok: true,
        runtime: "cloudflare-worker",
        hasKvCache: Boolean(env.CACHE),
        hasGitHubToken: Boolean(env.GITHUB_TOKEN),
      });
    }

    if (url.pathname === "/api/demo") {
      return jsonResponse(buildDemoResponse(parseDays(url)));
    }

    if (url.pathname === "/api/contributions") {
      return handleContributions(request, env, url);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
