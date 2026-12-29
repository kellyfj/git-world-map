import type { ContributionsResponse, ContributorRecord, LocationCluster } from "./types";

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

export function buildDemoResponse(days = 7): ContributionsResponse {
  const now = new Date();
  const since = new Date(now.getTime() - days * 86400 * 1000);

  const repos = [
    {
      name: "apache/pulsar",
      color: "#38bdf8",
      commitCount: 19,
      contributorCount: 5,
      url: "https://github.com/apache/pulsar",
      truncated: false,
    },
    {
      name: "cloudflare/workers-sdk",
      color: "#fb923c",
      commitCount: 17,
      contributorCount: 5,
      url: "https://github.com/cloudflare/workers-sdk",
      truncated: false,
    },
    {
      name: "astral-sh/uv",
      color: "#a78bfa",
      commitCount: 15,
      contributorCount: 4,
      url: "https://github.com/astral-sh/uv",
      truncated: false,
    },
  ];

  const contributors: ContributorRecord[] = [
    {
      key: "demo:maya",
      login: "maya-edge",
      name: "Maya Patel",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "San Francisco, CA",
      locationLabel: "San Francisco, US",
      lat: 37.7749,
      lon: -122.4194,
      geocodeSource: "builtin",
      commitCount: 6,
      latestCommitAt: hoursAgo(2),
      repos: ["cloudflare/workers-sdk"],
      latestCommits: [
        {
          sha: "a1b2c3d",
          message: "feat(wrangler): improve local KV snapshot reload latency",
          date: hoursAgo(2),
          repo: "cloudflare/workers-sdk",
          url: "https://github.com/cloudflare/workers-sdk",
        },
        {
          sha: "e4f5a6b",
          message: "fix(assets): preserve etag headers on conditional GET",
          date: hoursAgo(14),
          repo: "cloudflare/workers-sdk",
          url: "https://github.com/cloudflare/workers-sdk",
        },
      ],
    },
    {
      key: "demo:devon",
      login: "devon-stream",
      name: "Devon Brooks",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "San Francisco, CA",
      locationLabel: "San Francisco, US",
      lat: 37.7749,
      lon: -122.4194,
      geocodeSource: "builtin",
      commitCount: 4,
      latestCommitAt: hoursAgo(19),
      repos: ["apache/pulsar"],
      latestCommits: [
        {
          sha: "9f8e7d6",
          message: "fix(broker): guard topic policy refresh under rebalance",
          date: hoursAgo(19),
          repo: "apache/pulsar",
          url: "https://github.com/apache/pulsar",
        },
      ],
    },
    {
      key: "demo:lukas",
      login: "lukas-de",
      name: "Lukas Meyer",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Berlin, Germany",
      locationLabel: "Berlin, DE",
      lat: 52.52,
      lon: 13.405,
      geocodeSource: "builtin",
      commitCount: 5,
      latestCommitAt: hoursAgo(5),
      repos: ["astral-sh/uv"],
      latestCommits: [
        {
          sha: "77aa12c",
          message: "perf(resolver): fast-path wheel metadata cache hits",
          date: hoursAgo(5),
          repo: "astral-sh/uv",
          url: "https://github.com/astral-sh/uv",
        },
      ],
    },
    {
      key: "demo:claire",
      login: "claire-uk",
      name: "Claire Hughes",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "London, UK",
      locationLabel: "London, UK",
      lat: 51.5072,
      lon: -0.1276,
      geocodeSource: "builtin",
      commitCount: 4,
      latestCommitAt: hoursAgo(9),
      repos: ["cloudflare/workers-sdk"],
      latestCommits: [
        {
          sha: "4c3b2a1",
          message: "docs(containers): clarify Durable Object lifecycle hooks",
          date: hoursAgo(9),
          repo: "cloudflare/workers-sdk",
          url: "https://github.com/cloudflare/workers-sdk",
        },
      ],
    },
    {
      key: "demo:wei",
      login: "wei-cn",
      name: "Wei Zhang",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Beijing, China",
      locationLabel: "Beijing, CN",
      lat: 39.9042,
      lon: 116.4074,
      geocodeSource: "builtin",
      commitCount: 6,
      latestCommitAt: hoursAgo(4),
      repos: ["apache/pulsar"],
      latestCommits: [
        {
          sha: "bc12345",
          message: "perf(client): reduce lock contention in producer batching",
          date: hoursAgo(4),
          repo: "apache/pulsar",
          url: "https://github.com/apache/pulsar",
        },
      ],
    },
    {
      key: "demo:kenji",
      login: "kenji-jp",
      name: "Kenji Sato",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Tokyo, Japan",
      locationLabel: "Tokyo, JP",
      lat: 35.6762,
      lon: 139.6503,
      geocodeSource: "builtin",
      commitCount: 4,
      latestCommitAt: hoursAgo(11),
      repos: ["astral-sh/uv"],
      latestCommits: [
        {
          sha: "34def12",
          message: "fix(sync): handle symlinked venv paths cleanly",
          date: hoursAgo(11),
          repo: "astral-sh/uv",
          url: "https://github.com/astral-sh/uv",
        },
      ],
    },
    {
      key: "demo:priya",
      login: "priya-in",
      name: "Priya Nair",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Bengaluru, India",
      locationLabel: "Bengaluru, IN",
      lat: 12.9716,
      lon: 77.5946,
      geocodeSource: "builtin",
      commitCount: 4,
      latestCommitAt: hoursAgo(27),
      repos: ["apache/pulsar"],
      latestCommits: [
        {
          sha: "089ab12",
          message: "test(io): add retry backoff test for sink connectors",
          date: hoursAgo(27),
          repo: "apache/pulsar",
          url: "https://github.com/apache/pulsar",
        },
      ],
    },
    {
      key: "demo:sofia",
      login: "sofia-br",
      name: "Sofia Almeida",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "São Paulo, Brazil",
      locationLabel: "São Paulo, BR",
      lat: -23.5505,
      lon: -46.6333,
      geocodeSource: "builtin",
      commitCount: 3,
      latestCommitAt: hoursAgo(32),
      repos: ["cloudflare/workers-sdk"],
      latestCommits: [
        {
          sha: "56ef789",
          message: "chore(cli): tighten JSON schema validation errors",
          date: hoursAgo(32),
          repo: "cloudflare/workers-sdk",
          url: "https://github.com/cloudflare/workers-sdk",
        },
      ],
    },
    {
      key: "demo:liam",
      login: "liam-au",
      name: "Liam O'Connor",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Sydney, Australia",
      locationLabel: "Sydney, AU",
      lat: -33.8688,
      lon: 151.2093,
      geocodeSource: "builtin",
      commitCount: 3,
      latestCommitAt: hoursAgo(40),
      repos: ["astral-sh/uv"],
      latestCommits: [
        {
          sha: "f01e234",
          message: "feat(lock): surface platform markers in summary output",
          date: hoursAgo(40),
          repo: "astral-sh/uv",
          url: "https://github.com/astral-sh/uv",
        },
      ],
    },
    {
      key: "demo:elena",
      login: "elena-pl",
      name: "Elena Kowalska",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Warsaw, Poland",
      locationLabel: "Warsaw, PL",
      lat: 52.2297,
      lon: 21.0122,
      geocodeSource: "builtin",
      commitCount: 3,
      latestCommitAt: hoursAgo(15),
      repos: ["apache/pulsar"],
      latestCommits: [
        {
          sha: "dd55cc1",
          message: "refactor(admin): unify namespace quota validation helpers",
          date: hoursAgo(15),
          repo: "apache/pulsar",
          url: "https://github.com/apache/pulsar",
        },
      ],
    },
    {
      key: "demo:noah",
      login: "noah-nyc",
      name: "Noah Kim",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "New York, NY",
      locationLabel: "New York, US",
      lat: 40.7128,
      lon: -74.006,
      geocodeSource: "builtin",
      commitCount: 3,
      latestCommitAt: hoursAgo(7),
      repos: ["astral-sh/uv"],
      latestCommits: [
        {
          sha: "99aa33b",
          message: "docs(cache): explain offline wheel mirror configuration",
          date: hoursAgo(7),
          repo: "astral-sh/uv",
          url: "https://github.com/astral-sh/uv",
        },
      ],
    },
    {
      key: "demo:amina",
      login: "amina-ke",
      name: "Amina Otieno",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Nairobi, Kenya",
      locationLabel: "Nairobi, KE",
      lat: -1.2921,
      lon: 36.8219,
      geocodeSource: "builtin",
      commitCount: 2,
      latestCommitAt: hoursAgo(48),
      repos: ["cloudflare/workers-sdk"],
      latestCommits: [
        {
          sha: "1122aabb",
          message: "fix(types): export missing D1 batch result interface",
          date: hoursAgo(48),
          repo: "cloudflare/workers-sdk",
          url: "https://github.com/cloudflare/workers-sdk",
        },
      ],
    },
    {
      key: "demo:anon",
      login: "remote-hacker",
      name: "Alex Rivera",
      avatarUrl: null,
      profileUrl: "https://github.com",
      locationRaw: "Remote / Earth",
      locationLabel: null,
      lat: null,
      lon: null,
      geocodeSource: null,
      commitCount: 2,
      latestCommitAt: hoursAgo(22),
      repos: ["apache/pulsar", "cloudflare/workers-sdk"],
      latestCommits: [
        {
          sha: "fe99dc8",
          message: "fix(metrics): correct histogram bucket label escaping",
          date: hoursAgo(22),
          repo: "apache/pulsar",
          url: "https://github.com/apache/pulsar",
        },
      ],
    },
    {
      key: "demo:ghost",
      login: null,
      name: "Sam Chen",
      avatarUrl: null,
      profileUrl: null,
      locationRaw: null,
      locationLabel: null,
      lat: null,
      lon: null,
      geocodeSource: null,
      commitCount: 2,
      latestCommitAt: hoursAgo(60),
      repos: ["cloudflare/workers-sdk"],
      latestCommits: [
        {
          sha: "aa00bb1",
          message: "ci: speed up Windows matrix artifact caching",
          date: hoursAgo(60),
          repo: "cloudflare/workers-sdk",
          url: "https://github.com/cloudflare/workers-sdk",
        },
      ],
    },
  ];

  const clusters = new Map<string, LocationCluster>();
  for (const c of contributors) {
    if (c.lat === null || c.lon === null || !c.locationLabel) continue;
    const key = `${c.lat.toFixed(2)},${c.lon.toFixed(2)}`;
    const existing = clusters.get(key);
    if (!existing) {
      clusters.set(key, {
        key,
        label: c.locationLabel,
        lat: c.lat,
        lon: c.lon,
        commitCount: c.commitCount,
        contributorCount: 1,
        latestCommitAt: c.latestCommitAt,
        primaryRepo: c.repos[0],
        repos: [...c.repos],
        contributors: [c],
      });
    } else {
      existing.commitCount += c.commitCount;
      existing.contributorCount += 1;
      if (c.latestCommitAt > existing.latestCommitAt) {
        existing.latestCommitAt = c.latestCommitAt;
        existing.primaryRepo = c.repos[0];
      }
      for (const r of c.repos) {
        if (!existing.repos.includes(r)) existing.repos.push(r);
      }
      existing.contributors.push(c);
    }
  }

  const recentCommits = contributors
    .flatMap((c) =>
      c.latestCommits.map((commit) => ({
        ...commit,
        authorName: c.name,
        authorLogin: c.login,
        avatarUrl: c.avatarUrl,
        locationLabel: c.locationLabel,
        lat: c.lat,
        lon: c.lon,
      }))
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const mappedContributors = contributors.filter((c) => c.lat !== null).length;
  const mappedCommits = contributors
    .filter((c) => c.lat !== null)
    .reduce((sum, c) => sum + c.commitCount, 0);

  return {
    demo: true,
    repos,
    days,
    since: since.toISOString(),
    until: now.toISOString(),
    generatedAt: now.toISOString(),
    cached: false,
    rateLimit: { remaining: null, limit: null, resetAt: null, hasToken: false },
    stats: {
      totalCommits: contributors.reduce((sum, c) => sum + c.commitCount, 0),
      mappedCommits,
      totalContributors: contributors.length,
      mappedContributors,
      unlocatedContributors: contributors.length - mappedContributors,
      pendingProfiles: 0,
      pendingGeocodes: 0,
      locationCount: clusters.size,
    },
    locations: Array.from(clusters.values()).sort((a, b) => b.commitCount - a.commitCount),
    contributors: [...contributors].sort((a, b) => b.commitCount - a.commitCount),
    recentCommits,
  };
}
