# Demo mode

Visitors without a TMDB API key see a saved snapshot of TMDB data instead of an empty "add a key" page. The moment they
save a key, the site reloads with live data. If a deployment has no snapshot, the original "API key not found" page is shown.

## How it works

- `scripts/buildDemoData.mjs` fetches the snapshot (Popular 8 pages, Trending 4 pages, ~300 shows with details, cast, seasons
  season posters and season trailers, plus the search corpus; episode trailers are left out: one request per episode) into `public/demo-data/`. Images are not stored: the TMDB image CDN needs no key.
- **It is never committed** (`/public/demo-data` is gitignored). The deploy workflow runs the script before `vite build`, so every
  deploy ships a fresh snapshot that matches the code.
- `src/services/demo/demoClient.ts` answers the app's TMDB calls from those files, shaped like the real client. `useTheMovieDB`
  returns it when there is no key and a snapshot exists.
- Search is a local search over the snapshot's shows (name matches, ordered by popularity), so anything searchable has a page.
- Anything not in the snapshot shows a "That one isn't in the demo" notice.

## Caching

The deploy caches the snapshot (GitHub Actions cache, key = hash of `scripts/buildDemoData.mjs` + ISO week). Deploys reuse it for up
to a week; editing the script rebuilds it straight away. To force a refresh, change the script or delete the cache entry
(`gh cache list` / `gh cache delete`). A failed build (e.g. TMDB down) leaves no snapshot and does not fail the deploy.

## Setup (once)

Add the repository secret `TMDB_API_KEY` (Settings > Secrets and variables > Actions, or `gh secret set TMDB_API_KEY`).
Without it the build step logs a message and skips the snapshot.

Locally: `TMDB_API_KEY=... node scripts/buildDemoData.mjs`, then `yarn dev`, and open the site with no key saved.

## When you add a feature

If a page starts using another TMDB endpoint, add it to **both** `scripts/buildDemoData.mjs` and `src/services/demo/demoClient.ts`
(and keep trimming responses to the fields the UI reads: the snapshot is ~30 MB raw, ~8 MB compressed, and only what a page
needs is downloaded). Then check the page in demo mode.
