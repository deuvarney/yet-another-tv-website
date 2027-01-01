# Offline and demo audit

An audit of every existing feature against the rule in [AGENTS.md](../AGENTS.md) ("Every feature has an offline equivalent", issue #86):
the site has three modes, **live** (own TMDB key), **demo** (the saved snapshot, no key) and **offline** (the service worker's saved copy),
and a feature must behave sensibly in all three, or say honestly why it can't.

## How it was checked

- **Code**: for each feature, which TMDB calls it makes (`src/services/demo/demoClient.ts`, `scripts/buildDemoData.mjs`), what `src/sw.ts` / `src/sw/routes.ts` saves, what is kept in `localStorage`, and what the page does when a request fails.
- **Browser**: offline behaviour was run in Chromium with the service worker on and the connection cut (`context.setOffline(true)`, plus a refusal for snapshot files that were never saved, so they fail like a real lost connection). What the tests assert is in [e2e/offline.spec.ts](../e2e/offline.spec.ts) and [e2e/offline-features.spec.ts](../e2e/offline-features.spec.ts). The "live, offline" rows (a stubbed TMDB that refuses requests) were observed once with a throwaway test and are **not** kept as tests: they describe known gaps, which have issues.
- **Not verifiable here**: the browser tests answer every image with a 1x1 pixel and refuse YouTube, so how posters, backdrops, the mosaic and trailers behave with a real network cut is read from the code, not observed. Marked "not verified".

Legend: **yes** works and a browser test asserts it; **yes (code)** works by construction, not asserted by a test; **partial** works with a gap listed below; **n/a** does not apply.

## Features

| Feature | Demo mode | Offline | Fallback, not a blank | Saved data | Browser test |
|---|---|---|---|---|---|
| App shell, deep links (`/show/123` typed or reloaded) | yes | yes: precached `index.html`, every navigation under the base path is answered with it | n/a | n/a | `offline.spec.ts`, `browse.spec.ts` (deep links) |
| Installable app, update notice | n/a | yes: manifest, icons precached; a new version waits for "Reload" | n/a | n/a | `offline.spec.ts` (installable, updates) |
| Home list (Popular / Trending) | yes: `popular/N.json`, `trending/N.json`, 8 + 4 pages, then the "end of the demo list" notice | yes for pages that were loaded (snapshot files saved as used; with a key, TMDB answers kept 100 answers / 1 day); **a page of the list never opened offline is not an empty grid any more**: the list says so | yes: a notice under the list ("hasn't been saved on this device", or a retry button online), loading again by itself when the connection returns (#136) | n/a | `offline.spec.ts` (reload offline, live and demo), `offline-features.spec.ts` |
| Home filters (Country, Language, Genres) | yes: work on the loaded list; genre names are in the app (`constants/tvGenreMappings`) | yes: client-side only | n/a | on/off in `isHomeFiltersEnabled`; the chosen filters are in the address (`/?genres=&lang=&country=`), which the saved app opens offline | `offline-features.spec.ts` (filter offline, setting kept), `compact-toolbar.spec.ts`, `filter-links.spec.ts` |
| Show peek panel (hold the pointer on a poster) | yes: uses only the list item already loaded | yes (code): no request of its own; the backdrop picture comes from the image CDN, so it shows only if the browser has kept it | n/a: without the picture the panel has no background, the text still shows | n/a | `show-peek.spec.ts` (online only); offline not verified |
| Backdrop mosaic behind the list | yes: pictures from the CDN | **not verified**: pictures are the browser's own HTTP cache (not the worker, on purpose: see `sw.ts`); `onerror` drops a tile, and the layer is decorative | yes (code): nothing is drawn, nothing announced | n/a | `backdrops.spec.ts` (online only) |
| Posters, stills, profile pictures | yes: from the CDN (not in the snapshot) | **not verified**: only what the browser has kept | yes (code): `ImageLoader` settles on error and shows the placeholder | n/a | none offline |
| Show page (details, next episode, seasons list) | yes: `tv/ID.json`; "isn't in the demo" for shows outside it | yes for shows opened before; **unsaved show: see below** | demo: "You're offline"; live: the same wording in the page, with a retry button online (#136) | n/a | `offline.spec.ts`, `offline-features.spec.ts` |
| Cast and crew lists | yes: `tv/ID/credits.json` (top 30 cast, key crew) | yes with the show (same saved page) | yes: a failed cast request shows no cast, not an error | n/a | `offline-features.spec.ts` (cast and crew offline) |
| Season page (episodes, rotating posters, season rating) | yes: `season/N.json`, `season/N.images.json`; shows with many seasons keep the first and the latest few | yes for seasons opened before | demo: offline notice; live: the page's own notice and retry (#136) | n/a | `browse.spec.ts` (demo), `offline-features.spec.ts` (offline) |
| Episode page and pager | yes: episodes come with the season file | yes for episodes opened before | same as season page | n/a | `offline-features.spec.ts` |
| Season ratings (`isSeasonRatingsEnabled`) | yes: episode ratings are in the snapshot | yes (code): computed from the saved season | n/a | `localStorage` | none offline |
| Trailers and clips (`isYoutubeEnabled`) | partial: season trailers in `season/N.videos.json`; **episode trailers are not in the snapshot** (one request per episode), the page shows none and hides the opt-in notice | partial: the list of trailers is saved with the page; thumbnails (`i.ytimg.com`) and the player (YouTube) need a connection | yes: while offline the list says "Trailers need a connection" and Play and the larger view are disabled (#138) | on/off saved; "hide the notice" saved (`hideVideosOptInNotice`) | `settings.spec.ts` (setting), `offline-features.spec.ts` (offline) |
| Search bar and results page | yes: local search over `index.json` (only shows that have a page) and the "demo search only covers..." note | **needs a connection** with a key; in demo it works only if `index.json` was saved by an earlier search | yes: a failed search says "Couldn't search for" (not "No Search Results"), with the offline notice in demo mode and a retry in live mode; the dropdown says the search couldn't be done (#137) | recent searches: last 10 texts in `recentSearches` (version 1), on/off in `recentSearchesEnabled`; they work offline and in demo mode, and need no request | `search.spec.ts`, `search-panels.spec.ts`, `recent-searches.spec.ts` (demo); `offline-features.spec.ts` (offline, demo) |
| Search filters (genre, decade, language, rating, sort) | yes: work on the loaded results | yes (code): client-side | n/a | in the address (`?genres=&decade=&lang=&rating=&sort=`), not in `localStorage` | `search-panels.spec.ts` |
| Watchlist ("Add to watchlist" on the show page, the header button with the count, `g c`), its cards with Remove and Undo, and the calendar of upcoming episodes (a list by day, or a two-week calendar grid; the choice is kept in `calendarView`) | yes, with a fixed example list (`watchlist.json`, picked at build time) that cannot be changed: the calendar asks `tv/ID.json` of each of its shows; a snapshot with no such file keeps the visitor's own editable list | yes for shows opened before (the same saved `tv/ID.json`); the demo's example shows are fetched a few seconds after the first page settles, so its calendar opens offline too (`offline-features.spec.ts`); an unsaved one says "You're offline" (demo) or counts as not loaded | yes: empty list, nothing coming up, "some shows could not be loaded", and the retry notice when none loaded | the list in `watchlist` (version 1, id and name per show, at most 100) and the view in `calendarView`; the cards are drawn from the saved list alone, so they show with no connection (names only, no pictures or next episodes) | `watchlist-calendar.spec.ts` (online); offline not tested |
| Keyboard shortcuts (`/`, `?`, `g h`, `[`, `]`) | yes: no data | yes: keys and a help dialog, nothing is requested | n/a | on/off in `keyboardShortcutsEnabled` | `keyboard-shortcuts.spec.ts` (online; no network involved) |
| "What's new" dialog and version (footer button; opens by itself once after an update) | yes: no data | yes: the text is in the app's own files (precached), nothing is requested; `lastSeenVersion` is read and written locally | n/a | `lastSeenVersion` in `localStorage` (which version this device has been shown) | `whats-new.spec.ts` (opens with the connection cut) |
| Settings dialog | yes | yes: opens and saves offline | the key check says "Could not reach TMDB" and saves nothing | `tmdbApiKey`, `isYoutubeEnabled`, `isHomeFiltersEnabled`, `isSeasonRatingsEnabled`, `calmMode` | `settings.spec.ts`, `offline-features.spec.ts` (toggles kept offline, key check refused offline) |
| Entering a key (leave demo mode) | n/a | cannot work offline: the key is checked against TMDB first | yes, see above | `tmdbApiKey` | `offline-features.spec.ts` |
| Language menu (site language) | yes: 9 languages | yes: every language's messages are in the precache (lazy chunks), so a language never used still opens offline | yes: `language.loadFailed` if a file could not be loaded | `language` | `offline-features.spec.ts`, `i18n.spec.ts`, `language-menu.spec.ts` |
| Titles and descriptions in the site's language | yes: `translations/<language>.json`, saved as used | yes for a language used before; otherwise English (the file is not in the precache) | yes: falls back to English | `language` | `offline.spec.ts` (demo and live), `content-language.spec.ts` |
| Calm mode | n/a | yes (code): a stored setting plus CSS, no network | n/a | `calmMode` | `backdrops.spec.ts`, unit tests; not tested offline |
| Header trail (page name in the header) | n/a | yes (code): uses the page's own heading | n/a | n/a | `header-title.spec.ts` |
| Terms of service page | yes | yes: part of the precached app | n/a | n/a | `offline-features.spec.ts`, `tos.spec.ts` |
| Offline notice | n/a | yes: says what still works while offline | n/a | n/a | `offline.spec.ts` |
| Demo notices ("not in the demo", end of list, search note, banner) | yes | "not in the demo" is now only for files the snapshot lacks; an unsaved file offline gets the offline notice and the page loads by itself when the connection returns | yes | n/a | `browse.spec.ts`, `offline-features.spec.ts` |

## Fixed in this PR

- **A page that was never opened offline said "That one isn't in the demo"** (a show, season, episode or search in demo mode). It is in the snapshot, it just was not saved on the device. `DemoMissingError` now carries a reason (`missing` for a 404, `offline` when `fetch` failed and the browser is offline), `DemoMissNotice` shows the existing "You're offline" text for the second (no "add a key" button: a key does not help offline), and reloads the page once the connection is back. Unit test in `src/services/demo/demo.test.ts`; browser test "a show that was never opened says you are offline" (fails without the fix).
- Tests added for what already worked but had no test: season, episode and cast offline; filters offline; settings kept offline; key check refused offline; a never-used language offline; the terms page offline.

## Fixed since the audit

- #136, #137 and #138: a page, list or search that cannot load says so in place (`LoadFailedNotice`), clears its loading flag, and asks again when the connection returns; trailers say they need a connection. Browser tests in `offline-features.spec.ts`.

## Gaps filed as issues

| Gap | Issue |
|---|---|
| Live data offline is capped at 100 answers and one day | [#139](https://github.com/deuvarney/yet-another-tv-website/issues/139) |
| A CI check that every client method the app calls has a demo equivalent (optional item of #86) | [#140](https://github.com/deuvarney/yet-another-tv-website/issues/140) |

## Not covered by this audit

- Anything in the ideas issues (watchlist #40, calendar #42, people #38, galleries #35, ...) does not exist yet: each must follow the checklist when it is built.
- Pictures with a real network cut (posters, backdrops, mosaic, YouTube thumbnails): see "not verified" above.
- Live mode against the real TMDB: no key was used. The live rows come from a stubbed TMDB.
