export interface Env {
  ASSETS: Fetcher;
  CACHE?: KVNamespace;
  GITHUB_TOKEN?: string;
}

export interface CommitSummary {
  sha: string;
  message: string;
  date: string;
  repo: string;
  url: string;
}

export interface RepoSummary {
  name: string;
  color: string;
  commitCount: number;
  contributorCount: number;
  url: string;
  truncated: boolean;
  error?: string;
}

export interface ContributorRecord {
  key: string;
  login: string | null;
  name: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  locationRaw: string | null;
  locationLabel: string | null;
  lat: number | null;
  lon: number | null;
  geocodeSource: "builtin" | "nominatim" | null;
  commitCount: number;
  latestCommitAt: string;
  repos: string[];
  latestCommits: CommitSummary[];
}

export interface LocationCluster {
  key: string;
  label: string;
  lat: number;
  lon: number;
  commitCount: number;
  contributorCount: number;
  latestCommitAt: string;
  primaryRepo: string;
  repos: string[];
  contributors: ContributorRecord[];
}

export interface RateLimitInfo {
  remaining: number | null;
  limit: number | null;
  resetAt: string | null;
  hasToken: boolean;
}

export interface ContributionsResponse {
  demo: boolean;
  repos: RepoSummary[];
  days: number;
  since: string;
  until: string;
  generatedAt: string;
  cached: boolean;
  rateLimit: RateLimitInfo;
  stats: {
    totalCommits: number;
    mappedCommits: number;
    totalContributors: number;
    mappedContributors: number;
    unlocatedContributors: number;
    pendingProfiles: number;
    pendingGeocodes: number;
    locationCount: number;
  };
  locations: LocationCluster[];
  contributors: ContributorRecord[];
  recentCommits: (CommitSummary & {
    authorName: string;
    authorLogin: string | null;
    avatarUrl: string | null;
    locationLabel: string | null;
    lat: number | null;
    lon: number | null;
  })[];
}

export interface GeoResult {
  label: string;
  lat: number;
  lon: number;
  source: "builtin" | "nominatim";
}

export interface ProfileCacheEntry {
  login: string;
  name: string | null;
  location: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
  fetchedAt: number;
}
