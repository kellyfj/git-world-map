import type { CommitSummary, ProfileCacheEntry, RateLimitInfo } from "../types";
import type { FetchContext, RawContributor, RepoContributionFetcher, RepoFetchResult } from "./interface";

const REPO_PATTERN = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const PROFILE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_PAGES_UNAUTH = 2; // 200 commits max without token to stay gentle on rate limits
const MAX_PAGES_WITH_TOKEN = 5; // 500 commits max when GITHUB_TOKEN is configured
const MAX_COMMITS_PER_CONTRIBUTOR = 6;

interface GitHubCommitItem {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: {
      name?: string;
      date?: string;
    } | null;
    committer: {
      date?: string;
    } | null;
  };
  author: {
    login?: string;
    avatar_url?: string;
    html_url?: string;
    type?: string;
  } | null;
}

interface GitHubUserResponse {
  login: string;
  name: string | null;
  location: string | null;
  avatar_url: string | null;
  html_url: string | null;
}

export function isValidRepoName(repo: string): boolean {
  if (!REPO_PATTERN.test(repo)) return false;
  const [owner, name] = repo.split("/");
  return owner !== "." && owner !== ".." && name !== "." && name !== "..";
}

function updateRateLimit(headers: Headers, target: RateLimitInfo): void {
  const remaining = headers.get("x-ratelimit-remaining");
  const limit = headers.get("x-ratelimit-limit");
  const reset = headers.get("x-ratelimit-reset");
  if (remaining !== null) {
    const n = Number.parseInt(remaining, 10);
    if (Number.isFinite(n)) target.remaining = n;
  }
  if (limit !== null) {
    const n = Number.parseInt(limit, 10);
    if (Number.isFinite(n)) target.limit = n;
  }
  if (reset !== null) {
    const sec = Number.parseInt(reset, 10);
    if (Number.isFinite(sec)) target.resetAt = new Date(sec * 1000).toISOString();
  }
}

function githubHeaders(token?: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "git-world-map/0.1 (Cloudflare Worker)",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function firstLine(message: string): string {
  const line = (message || "").split("\n")[0].trim();
  return line.length > 140 ? `${line.slice(0, 137)}...` : line || "(no commit message)";
}

function formatGitHubError(status: number, headers: Headers, repo: string): string {
  if (status === 404) return `Repository "${repo}" was not found or is private.`;
  if (status === 403 || status === 429) {
    const remaining = headers.get("x-ratelimit-remaining");
    const reset = headers.get("x-ratelimit-reset");
    if (remaining === "0" && reset) {
      const mins = Math.max(1, Math.ceil((Number.parseInt(reset, 10) * 1000 - Date.now()) / 60000));
      return `GitHub API rate limit reached. Resets in ~${mins} min (add a GITHUB_TOKEN secret to raise the limit to 5,000/hr).`;
    }
    return `GitHub API access limited (HTTP ${status}). Try again shortly or configure GITHUB_TOKEN.`;
  }
  if (status === 409) return `Repository "${repo}" is empty.`;
  return `GitHub API returned HTTP ${status} for "${repo}".`;
}

export class GitHubRestFetcher implements RepoContributionFetcher {
  async fetchRepo(repo: string, color: string, ctx: FetchContext): Promise<RepoFetchResult> {
    const repoUrl = `https://github.com/${repo}`;
    const headers = githubHeaders(ctx.env.GITHUB_TOKEN);
    const commits: GitHubCommitItem[] = [];
    let truncated = false;

    const maxPages = ctx.env.GITHUB_TOKEN ? MAX_PAGES_WITH_TOKEN : MAX_PAGES_UNAUTH;

    for (let page = 1; page <= maxPages; page += 1) {
      const url = new URL(`https://api.github.com/repos/${repo}/commits`);
      url.searchParams.set("since", ctx.sinceIso);
      url.searchParams.set("until", ctx.untilIso);
      url.searchParams.set("per_page", "100");
      url.searchParams.set("page", String(page));

      const res = await fetch(url.toString(), { headers });
      updateRateLimit(res.headers, ctx.rateLimit);

      if (!res.ok) {
        if (page === 1) {
          return {
            name: repo,
            color,
            url: repoUrl,
            commitCount: 0,
            contributorCount: 0,
            truncated: false,
            error: formatGitHubError(res.status, res.headers, repo),
            contributors: [],
            recentCommits: [],
          };
        }
        truncated = true;
        break;
      }

      const pageItems = (await res.json()) as GitHubCommitItem[];
      if (!Array.isArray(pageItems) || pageItems.length === 0) break;

      commits.push(...pageItems);
      if (pageItems.length < 100) break;
      if (page === maxPages) truncated = true;
    }

    const byContributor = new Map<string, RawContributor>();
    const recentCommits: RepoFetchResult["recentCommits"] = [];

    for (const item of commits) {
      const login = item.author?.login || null;
      const authorName = item.commit?.author?.name?.trim() || login || "Unknown";
      const key = login ? `gh:${login.toLowerCase()}` : `name:${authorName.toLowerCase()}`;
      const date =
        item.commit?.author?.date || item.commit?.committer?.date || new Date().toISOString();
      const summary: CommitSummary = {
        sha: (item.sha || "").slice(0, 7),
        message: firstLine(item.commit?.message || ""),
        date,
        repo,
        url: item.html_url || `${repoUrl}/commit/${item.sha}`,
      };

      recentCommits.push({
        ...summary,
        authorName,
        authorLogin: login,
        avatarUrl: item.author?.avatar_url || null,
      });

      let record = byContributor.get(key);
      if (!record) {
        record = {
          key,
          login,
          name: authorName,
          avatarUrl: item.author?.avatar_url || null,
          profileUrl: item.author?.html_url || (login ? `https://github.com/${login}` : null),
          locationRaw: null,
          commitCount: 0,
          latestCommitAt: date,
          repos: [repo],
          latestCommits: [],
        };
        byContributor.set(key, record);
      }

      record.commitCount += 1;
      if (date > record.latestCommitAt) {
        record.latestCommitAt = date;
      }
      if (record.latestCommits.length < MAX_COMMITS_PER_CONTRIBUTOR) {
        record.latestCommits.push(summary);
      }
    }

    // Prioritize enriching top contributors first so the map looks rich immediately.
    const sorted = Array.from(byContributor.values()).sort(
      (a, b) => b.commitCount - a.commitCount
    );

    const now = Date.now();
    for (const contributor of sorted) {
      if (!contributor.login) continue;
      const cacheKey = contributor.login.toLowerCase();
      const cached = ctx.profileCache[cacheKey];

      if (cached && now - cached.fetchedAt < PROFILE_TTL_MS) {
        contributor.locationRaw = cached.location;
        if (cached.name) contributor.name = cached.name;
        if (cached.avatarUrl) contributor.avatarUrl = cached.avatarUrl;
        if (cached.profileUrl) contributor.profileUrl = cached.profileUrl;
        continue;
      }

      // Skip bot accounts to avoid wasting API calls & subrequests.
      if (contributor.login.endsWith("[bot]") || contributor.login.endsWith("-bot")) {
        continue;
      }

      if (ctx.remainingProfileFetches <= 0) {
        ctx.pendingProfiles += 1;
        continue;
      }

      // Stop eagerly if we are completely out of unauthenticated quota.
      if (ctx.rateLimit.remaining !== null && ctx.rateLimit.remaining <= 1) {
        ctx.pendingProfiles += 1;
        continue;
      }

      ctx.remainingProfileFetches -= 1;

      try {
        const res = await fetch(
          `https://api.github.com/users/${encodeURIComponent(contributor.login)}`,
          { headers }
        );
        updateRateLimit(res.headers, ctx.rateLimit);
        if (!res.ok) continue;

        const profile = (await res.json()) as GitHubUserResponse;
        const entry: ProfileCacheEntry = {
          login: profile.login || contributor.login,
          name: profile.name || null,
          location: profile.location?.trim() || null,
          avatarUrl: profile.avatar_url || contributor.avatarUrl,
          profileUrl: profile.html_url || contributor.profileUrl,
          fetchedAt: now,
        };
        ctx.profileCache[cacheKey] = entry;
        ctx.profileCacheDirty = true;

        contributor.locationRaw = entry.location;
        if (entry.name) contributor.name = entry.name;
        if (entry.avatarUrl) contributor.avatarUrl = entry.avatarUrl;
        if (entry.profileUrl) contributor.profileUrl = entry.profileUrl;
      } catch {
        // Leave profile unenriched; will retry on a future refresh.
      }
    }

    return {
      name: repo,
      color,
      url: repoUrl,
      commitCount: commits.length,
      contributorCount: sorted.length,
      truncated,
      contributors: sorted,
      recentCommits: recentCommits.slice(0, 60),
    };
  }
}
