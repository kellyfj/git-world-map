# Commit Atlas (`git-world-map`)

A lightweight **Cloudflare Worker + Static Assets** app that plots contributors to public GitHub repositories over the last 24h / 7d / 14d on an interactive dark-mode world map.

**Live demo**: https://git-world-map.frankkelly.workers.dev

## Architecture

```text
Browser (Leaflet + Esri Dark Gray Canvas, zero-build JS)
   │
   ▼
Cloudflare Worker (`src/index.ts`)
   ├── Static Assets (`public/`)
   ├── GET /api/health
   ├── GET /api/demo               (built-in sample dataset)
   └── GET /api/contributions      (multi-repo commit + location aggregation)
          ├── KV cache (`CACHE`)   (15 min snapshots + packed profile/geo maps)
          ├── RepoContributionFetcher (`src/fetchers/interface.ts`)
          │     └── GitHubRestFetcher (`src/fetchers/github.ts`)
          └── Geocoder (`src/geocode.ts`)
                ├── Built-in lookup table (~150+ major hubs, 0 HTTP calls)
                └── Polite Nominatim fallback (positive + negative cached)
```

## Key Cloudflare & Systems Design Decisions

1. **Free-tier 50-subrequest budget awareness**: Profile and geocode caches are packed into single KV keys (`profiles:v1`, `geo:v1`) instead of 1 KV `get()` per contributor, keeping typical cold loads well below the 50-subrequest limit. Uncached profile and Nominatim calls are bounded per request (`12` profiles, `3` geocodes) and return `pendingProfiles` / `pendingGeocodes` so the UI offers an incremental **"Enrich more"** action.
2. **Negative caching for geocoding**: Unresolvable strings (e.g., `"The Moon"`, `"127.0.0.1"`) are cached as `null` for 7 days so they are never re-queried against OpenStreetMap Nominatim.
3. **Clean Worker → Container seam**: `src/fetchers/interface.ts` defines `RepoContributionFetcher`. Today it runs on a pure **V8 isolate** (`GitHubRestFetcher`, $0 Free tier, millisecond cold starts). To evolve this into a hybrid **Worker + Durable Object + Go Container** architecture:
   - The **Worker** remains the edge front door (static UI, validation, KV/D1 cache).
   - A **Durable Object** provides per-repo single-flight coordination (preventing thundering-herd refreshes).
   - A **Go Container** wakes on cache miss, runs `git clone --filter=blob:none --bare` + `git log --since=...` (lifting GitHub REST limits and supporting GitLab / self-hosted git / `.mailmap`), and scales back to zero.
4. **Safe DOM rendering**: All GitHub strings (commit messages, author names, locations) are rendered via `textContent` and validated `http(s)` URLs.

## Local Development

```bash
npm install
npm run typecheck
npm run dev
```

Then open the local URL printed by Wrangler (typically `http://localhost:8787`).

### Optional: Raise GitHub API rate limit (60/hr → 5,000/hr)

Copy `.dev.vars.example` to `.dev.vars` and add a GitHub Personal Access Token (no scopes needed for public repos):

```bash
cp .dev.vars.example .dev.vars
```

## Deploying to Cloudflare

1. Log in:
   ```bash
   npx wrangler login
   ```
2. Create a KV namespace for caching and paste the returned `id` into `wrangler.jsonc`:
   ```bash
   npx wrangler kv namespace create CACHE
   ```
3. Optional: add your GitHub token secret:
   ```bash
   npx wrangler secret put GITHUB_TOKEN
   ```
4. Deploy:
   ```bash
   npm run deploy
   ```
