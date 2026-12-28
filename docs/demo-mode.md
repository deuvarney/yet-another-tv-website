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
- **Languages.** The snapshot is English. The titles, descriptions and taglines of its shows in the site's other languages are in
  `translations/<language>.json` (`{ "<show id>": { name, overview, tagline } }`, only where TMDB has a translation that differs from the
  English). They come with each show's details request (`append_to_response=translations`), so they cost no extra requests; which TMDB
  entry is used for which language is `scripts/translations.mjs`. The demo client loads the file for the current language once, when it
  is first needed, and puts the text over the English one on the lists, search and the show page. A language with no file, or a show with
  no translation, shows English. **Seasons and episodes stay English** in the demo (translating them would need a request per season).
- **The example watchlist.** `watchlist.json` (`{ "shows": [{ id, name }] }`) is the demo's fixed watchlist, picked at build time by `scripts/demoWatchlist.mjs` (unit tested): up to 8 shows with an episode in the next 21 days, **one per day** (the most popular of that day, the days spread evenly across the window; most shows air within a day or two of each other, so the soonest few would all fall on the same day), listed soonest first, filled with the most popular shows to at least 4. `useWatchlist` (`src/hooks/useWatchlist.ts`) uses it in demo mode: the calendar is filled from the first visit, and adding or removing is switched off (the show page's button only shows whether the show is on it, the calendar has no Remove buttons, both say why and offer "Add API key"). The visitor's own saved list is neither shown nor changed in the demo, and is back as soon as they add a key. A snapshot without the file (one from before it existed) keeps the old behaviour: the visitor's own list, editable. A few seconds after the page settles the demo fetches each example show's `tv/ID.json` (the calendar's request), so the service worker keeps them and the calendar opens offline. The cache key hashes `buildDemoData.mjs` only, so after changing `demoWatchlist.mjs` change that file too.
- Search is a local search over the snapshot's shows (name matches, ordered by popularity), so anything searchable has a page.
- Anything not in the snapshot shows a "That one isn't in the demo" notice. A file that could not be fetched because the browser is offline (it may be in the snapshot, just not saved on this device) shows the "You're offline" notice instead, and the page reloads when the connection returns.

## Caching

The deploy caches the snapshot (GitHub Actions cache, key = hash of `scripts/buildDemoData.mjs` + ISO week). Deploys reuse it for up
to a week; editing the script rebuilds it straight away. To force a refresh, change the script or delete the cache entry
(`gh cache list` / `gh cache delete`), or run the refresh workflow below. A failed build (e.g. TMDB down) leaves no snapshot and does
not fail an ordinary deploy: the site ships without one (a warning and the job summary say so) and falls back to the "add an API key"
page. The key is made in one place, `scripts/demoCacheKey.mjs`, which both workflows run: never write it out in a workflow.

### Keeping it fresh (`.github/workflows/refresh-demo.yml`)

GitHub drops cache entries that were not used for 7 days, and nothing else rebuilds the snapshot while nobody deploys, so a weekly
check looks after it. It makes **no TMDB request** unless it decides a rebuild is needed.

- **When.** Thursdays 03:17 UTC (`schedule`), or by hand: `gh workflow run refresh-demo.yml` (add `-f force=true` to refresh whatever the
  check says, `-f max_age_days=5` to try another age limit). To change the schedule edit the `cron` line in the workflow (UTC, five fields;
  the minute is off the hour on purpose). GitHub switches scheduled workflows off after 60 days without repository activity: re-enable
  it on the Actions tab if that ever happens.
- **The check** (job `check`, no secrets, read-only permissions; the decision is `scripts/demoRefresh.mjs`, unit tested). The snapshot is
  *stale*, and a refresh starts, when any of these holds: there is no cache entry for the current key (`gh cache list`: evicted, never
  saved, or a new week or script version); the live `demo-data/meta.json` (read from the published site) has no `generatedAt` or it is
  older than 8 days; or the site has no snapshot at all. The reasons are written to the run summary. If the site cannot be read (a
  server error, not a 404) the check fails rather than guesses. If a deploy is already queued or running it does nothing: that deploy
  saves the entry and publishes a fresh snapshot itself.
- **Everything fresh:** the run ends after the check, and says so in its summary.
- **The refresh** (job `refresh`, only `actions: write`) starts `deploy.yml` with `require_snapshot=true` and waits for it. The deploy
  runs CI, restores or builds the snapshot (this is the only place `TMDB_API_KEY` is read), saves the cache and publishes. A failed
  deploy fails the refresh run, which is how a failure reaches you (the summary links the deploy run).
- **A refresh never replaces a good snapshot with none.** With `require_snapshot` the deploy stops before building the site if no
  snapshot was restored or built, so the previous deploy (with its snapshot) stays live. An ordinary push to `main` is not held back by
  TMDB being down; it still ships without a snapshot (and warns), as before.
- A refresh and a normal deploy never run at the same time: the refresh is just a run of `deploy.yml`, which has the `pages`
  concurrency group (a newer run waits).

Not done yet (ideas in issue #84): keeping unchanging shows/seasons from the previous snapshot, a rotating partial refresh, and splitting
a show's file by section. The whole snapshot is rebuilt when a refresh is needed.

The service worker keeps snapshot files as they are used (stale-while-revalidate, see `src/sw.ts`), so a language's translations work offline
after it has been used online. Visitors with their own key get the same for live data: answers are kept for a day under their full
address, which includes the `language`, so one language never answers for another.

## Setup (once)

Add the repository secret `TMDB_API_KEY` (Settings > Secrets and variables > Actions, or `gh secret set TMDB_API_KEY`).
Without it the build step logs a message and skips the snapshot.

Locally: `TMDB_API_KEY=... node scripts/buildDemoData.mjs`, then `yarn dev`, and open the site with no key saved.

## When you add a feature

If a page starts using another TMDB endpoint, add it to **both** `scripts/buildDemoData.mjs` and `src/services/demo/demoClient.ts`
(and keep trimming responses to the fields the UI reads: the snapshot is ~30 MB raw, ~8 MB compressed, and only what a page
needs is downloaded). Then check the page in demo mode.

Feature by feature (demo, offline, saved data, tests): [offline-audit.md](offline-audit.md).
