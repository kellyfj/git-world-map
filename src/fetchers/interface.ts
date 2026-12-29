import type { CommitSummary, Env, ProfileCacheEntry, RateLimitInfo } from "../types";

export interface RawContributor {
  key: string;
  login: string | null;
  name: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  locationRaw: string | null;
  commitCount: number;
  latestCommitAt: string;
  repos: string[];
  latestCommits: CommitSummary[];
}

export interface RepoFetchResult {
  name: string;
  color: string;
  url: string;
  commitCount: number;
  contributorCount: number;
  truncated: boolean;
  error?: string;
  contributors: RawContributor[];
  recentCommits: (CommitSummary & {
    authorName: string;
    authorLogin: string | null;
    avatarUrl: string | null;
  })[];
}

export interface FetchContext {
  env: Env;
  days: number;
  sinceIso: string;
  untilIso: string;
  profileCache: Record<string, ProfileCacheEntry>;
  profileCacheDirty: boolean;
  remainingProfileFetches: number;
  pendingProfiles: number;
  rateLimit: RateLimitInfo;
}

/**
 * Clean seam between the Worker orchestration layer and the git data source.
 *
 * Today this is backed by `GitHubRestFetcher` (pure Worker, zero cold start,
 * Free tier friendly). It can be swapped for a `ContainerGitFetcher` backed by
 * a Durable Object + Go Container running real `git clone --filter=blob:none`
 * to lift REST API rate limits and support non-GitHub remotes.
 */
export interface RepoContributionFetcher {
  fetchRepo(repo: string, color: string, ctx: FetchContext): Promise<RepoFetchResult>;
}
