# Yet Another TV Website (YATW)

Browse trending and popular TV shows, their seasons, episodes, cast and what airs next, powered by [TMDB](https://www.themoviedb.org/).
It runs entirely in the browser (no server of its own), and works **without an account or API key** thanks to a saved
snapshot of TMDB data ("demo mode").

**Live site: <https://deuvarney.github.io/yet-another-tv-website/>**

| | |
|---|---|
| ![Home page on desktop](docs/screenshots/desktop-home.jpg) | ![Show page on desktop](docs/screenshots/desktop-show.jpg) |
| ![Season page on desktop](docs/screenshots/desktop-season.jpg) | ![Settings dialog on desktop](docs/screenshots/desktop-settings.jpg) |

On a phone (home, show, season, settings):

<p>
  <img src="docs/screenshots/mobile-home.jpg" alt="Home page on a phone" width="195">
  <img src="docs/screenshots/mobile-show.jpg" alt="Show page on a phone" width="195">
  <img src="docs/screenshots/mobile-season.jpg" alt="Season page on a phone" width="195">
  <img src="docs/screenshots/mobile-settings.jpg" alt="Settings dialog on a phone" width="195">
</p>

(The screenshots were taken from the live demo with the device's "reduce motion" setting on, so Calm mode shows as on.)

## Features

- Home: **Popular** and **Trending** lists with infinite scroll; filters by country, language and genre (on by default; Settings > Features can turn them off).
- **Backdrop mosaic** behind the home list: the listed shows' own backdrop pictures in tiles of different sizes (two small beside a large one, then mirrored), each fading to another picture every few seconds and drifting past more slowly than the cards as you scroll. Decorative only; drawn on canvases so it does not count as the page's main content for load timing. Still in Calm mode, and left out when the browser asks to save data.
- **Show peek**: rest the mouse on a poster for a moment and it opens into a wider panel over its neighbours, with the show's backdrop, rating, genres and overview. Mouse only (touch has no hover); the poster itself stays the link, so keyboard and screen-reader users lose nothing.
- **Search** with a live dropdown and a results page with filters.
- **Show pages**: details, genres, rating, a **countdown to the next episode**, seasons, the cast (carousel plus full list) and key crew.
- **Season and episode pages**: episode list with air dates and ratings, a season poster carousel, and an **episode ratings heatmap**
  for the season (off by default: Settings > Features > Episode ratings).
- **Trailers and videos** played in YouTube's player, **off by default** because YouTube sets cookies (Settings > Features > Trailers & videos).
- **Calm mode** (Settings > Accessibility): stops animation and anything that moves by itself. Until you choose, it follows your device's "reduce motion" setting.
- **Nine languages** (English, Spanish, Simplified Chinese, Hindi, Arabic, Brazilian Portuguese, French, German, Japanese), chosen from your browser's language settings, with a switcher in the header and in Settings. Arabic lays the page out right-to-left. **The translations are machine-made and have not been reviewed by native speakers.** **Show titles and descriptions follow the language too**: with your own key the site asks TMDB for it, and the demo carries translated titles and descriptions for its shows; where TMDB has no translation the English text is shown. Cast, trailers and posters stay as TMDB provides them, and in the demo seasons and episodes stay in English.
- **Installable and offline**: a service worker makes it installable as an app and lets pages you have already seen open without a connection.
- **What's new**: a dialog with the highlights of the current version (opens by itself once after an update, and from the footer), and [CHANGELOG.md](CHANGELOG.md) with every change.
- **Demo mode**: with no API key the site reads a saved TMDB snapshot instead (a few hundred popular shows, searchable). Add a free key in Settings and it switches to live data.

## How it works

```mermaid
flowchart LR
    subgraph Browser
        App["React app<br/>(Redux Toolkit, React Router)"]
        SW["Service worker<br/>(Workbox)"]
        LS[("localStorage<br/>key + settings")]
        App --- LS
        App <--> SW
    end
    Pages["GitHub Pages<br/>app + /demo-data/ snapshot"]
    TMDB["TMDB API<br/>api.themoviedb.org"]
    Img["TMDB image CDN"]
    SW -->|"no key: demo snapshot"| Pages
    SW -->|"your own key: live data"| TMDB
    SW -->|"posters and backdrops"| Img

    subgraph "On every push to main"
        Check["CI: lint, types, unit tests,<br/>build, stories, browser tests, Lighthouse, audit"]
        Snap["scripts/buildDemoData.mjs<br/>(repository secret TMDB_API_KEY)"]
        Build["yarn build"]
        Check --> Snap --> Build --> Pages
    end
    Snap -.->|"fetches once, cached up to a week"| TMDB
```

- With **no key** the app asks `demoClient` (`src/services/demo/`), which answers the same calls as the real client from the
  JSON files under `/demo-data/`. With **your key** it calls TMDB directly from your browser.
- The snapshot is built during deploy and never committed. Details: [docs/demo-mode.md](docs/demo-mode.md).
- The service worker (`src/sw.ts`) saves the app so it opens offline, leaves posters to the browser's own cache (routing them through the worker made scrolling slower), keeps
  TMDB answers for a day as a fallback when you are offline, and serves the snapshot from its saved copy while it fetches a fresh one.
- GitHub Pages answers an unknown address (a deep link such as `/show/123`) with a 404 page. The build generates a `404.html`
  that remembers the address and redirects to the home page, which restores it. See [AGENTS.md](AGENTS.md) for the details.

## Why it is built this way

- **Client-only.** Nothing to host or pay for beyond static files on GitHub Pages, and nothing of yours on a server.
- **A saved demo snapshot.** A visitor can use the site in one click, with no sign-up, and the live site does not spend a TMDB key's
  rate limit on every visitor. It is generated at deploy (never committed) so it always matches the code that reads it.
- **Your key stays in your browser.** It is stored in `localStorage` and sent only to TMDB. See [Privacy](#privacy).
- **GitHub Pages.** Free, and the deploy is a workflow in the repository. The cost is the 404 redirect trick above.
- **React 19, Vite, Redux Toolkit.** A plain single-page app: Vite for fast builds, Redux Toolkit for the few things shared between
  pages (the key, settings, demo state), React Router for pages, Tailwind CSS 4 plus SCSS and shadcn/Radix components for the UI.
- **A vendored TMDB client.** The TMDB wrapper `moviedb-promise` is copied into `src/modules/moviedb-promise-main` (since the first commit)
  instead of being an npm dependency, so the app can use and change a typed, promise-based client without publishing a fork. It has its own `package.json`, lockfile and
  `prepare` build, and is audited and kept up to date separately (see [AGENTS.md](AGENTS.md)).

## Getting started

Requirements: Node 26, the current long-term-support release (see `.nvmrc`; 22.19 or newer also works) and Yarn 1 (`corepack enable` gives you the pinned version).

```sh
yarn install --frozen-lockfile
yarn --cwd src/modules/moviedb-promise-main install --frozen-lockfile   # the vendored TMDB client has its own lockfile
git checkout -- src/modules   # the install rebuilds tracked files in the vendored client: don't commit them
yarn dev                      # http://localhost:5173
```

With no key the site opens in demo mode, but a local checkout has no snapshot (it is only built at deploy), so you will see the
"API key not found" page. Either:

- **Use your own key.** Create a free account at [themoviedb.org](https://www.themoviedb.org/), request an API key
  (the **API Key**, not the Read Access Token), and paste it into Settings (the sliders button, top right). It is saved in your browser only.
- **Or build the demo snapshot locally** (about 1,750 TMDB requests):
  `TMDB_API_KEY=your_key node scripts/buildDemoData.mjs`, then open the site with no key saved. The snapshot lands in `public/demo-data/`, which is git-ignored.

`src/config/apiKeys.ts` is a tracked file holding an all-zeros placeholder. Do not put a real key in it (see [AGENTS.md](AGENTS.md)); use Settings instead.

## Scripts

| Command | What it does |
|---|---|
| `yarn dev` | Vite dev server with hot reload, reachable on your network (`vite --host`) |
| `yarn build` | Type-check (`tsc -b`), then build to `dist/` for the GitHub Pages sub-path (also writes `404.html`, `sitemap.xml` and the service worker) |
| `yarn preview` | Serve `dist/` with Vite's preview server |
| `yarn lint` | ESLint |
| `yarn typecheck` | `tsc -b` |
| `yarn test` | Unit tests (Vitest, one run) |
| `yarn test:watch` | Vitest in watch mode |
| `yarn storybook` | The component library: every shared component in its states, in any language, with an accessibility panel (http://localhost:6006) |
| `yarn build-storybook` | Build it to `storybook-static/` (CI does, so the stories keep compiling) |
| `yarn test:stories` | Render every story in a browser and fail on accessibility violations (needs `yarn playwright install chromium` once) |
| `yarn test:e2e` | Playwright browser tests against `dist/` (run `yarn build` first; needs `yarn playwright install chromium` once) |
| `yarn lighthouse` | Lighthouse audit of the built site (run `yarn build` first); fails below the limits in `scripts/lighthouse.mjs` |
| `yarn build:icons` | Redraw the app icons and social preview image in `public/` from the logo (uses Playwright's Chromium) |

## Testing

- **Unit tests** (`yarn test`): Vitest, next to the code they cover (`*.test.ts`): the demo client, service worker routing, calm mode, credits, date formatting, the 404 and sitemap generators.
- **Browser tests** (`yarn test:e2e`): Playwright in Chromium, at a desktop and a phone size, against the **built** site served by
  `e2e/support/pagesServer.mjs`, which behaves like GitHub Pages (unknown addresses get `404.html`), so deep links are tested for real.
  They run in demo mode on a **made-up snapshot** (`e2e/support/snapshot.ts`: three invented shows, "today" pinned to a fixed date), so they
  need no API key or network, never change with TMDB, and fail on any console error or request to an outside host.
- **Component stories** (`yarn test:stories`): each shared component has a Storybook story per state (`*.stories.tsx` next to it). Every story is rendered in a browser and checked with axe, so a component that breaks the accessibility rules fails before it reaches a page. The toolbar switches the language (Arabic flips the layout) and Calm mode.
- **Accessibility**: `e2e/a11y.spec.ts` runs [axe](https://github.com/dequelabs/axe-core) on every page type, the search dropdown and the Settings dialog, and fails on any violation.
- **Lighthouse** (`yarn lighthouse`): audits home, show, season, episode and search pages with mobile settings. Accessibility, best practices and
  SEO must score 100 and layout shift must stay under 0.1; performance is reported and only warns, because it depends on the machine.

## CI/CD

- **CI** (`.github/workflows/ci.yml`) runs on every pull request, as the single required check `check`: install, lint, type check, unit tests, build,
  browser tests, component stories, Lighthouse and `yarn audit` of production dependencies (for the site and for the vendored client). `main` is protected: `check` must pass.
- **Deploy** (`.github/workflows/deploy.yml`) runs on push to `main`. It runs the same CI first (pushes never skip tests), then builds the demo snapshot
  (cached up to a week), builds the site and publishes it to GitHub Pages.
- **`skip-e2e` label**: only a person adds it to a pull request, to skip the slow browser tests and Lighthouse (lint, types, unit tests, build and audit always run).
  Skipped pull requests get an `e2e-not-run` label, which is removed only after the full run has passed. Deploys never skip.
- **Dependabot** (`.github/dependabot.yml`) opens weekly pull requests for npm (site and vendored client) and GitHub Actions, grouping minor and patch updates.

## Accessibility

Every page is scanned with axe in CI, and Lighthouse requires a 100 accessibility score. Calm mode and the device's reduce-motion setting are respected.
Automated tools only catch part of the problems: testing with real screen readers and devices has not been done. No skip-to-content link yet.

## Offline and installing

In a browser that supports it, use "Install" (or "Add to Home Screen") to install the site as an app. Once installed or after the first visit,
the app opens without a connection, and so do pages you have already viewed (with demo data, or with your own key's answers from the last day).
A new version waits until you choose to reload, so a page is never swapped out under you. Pages you have not visited cannot load offline, and posters come from your browser's own cache, so they may be missing.

Contributing: every new feature must also work in demo mode and offline, or say why it can't. See [AGENTS.md](AGENTS.md#every-feature-has-an-offline-equivalent) and [docs/demo-mode.md](docs/demo-mode.md).

## Privacy

- Your TMDB key and settings are stored in your browser's `localStorage`. The key is sent only to TMDB (`api.themoviedb.org`), straight from your browser. There is no server of ours to send it to.
- TMDB answers are saved in your browser's cache for up to a day, so pages can open offline (posters are kept by the browser's normal cache). Clearing site data removes them.
- Trailers are off by default. Turning them on loads thumbnails from, and plays videos in, YouTube's player, which may set cookies or store data (Google).
- Anything in the browser, such as extensions, can read the key from `localStorage`. The site's own [terms page](https://deuvarney.github.io/yet-another-tv-website/tos) says more.
- Demo mode makes no request to TMDB's API: it reads the snapshot from this site (posters still come from TMDB's image CDN).

## Releases

The site is deployed from `main` on every merge. A **release** is a version number, a changelog entry, a tag and a GitHub release, so visitors (and you) can say what changed since last time.

- **While working**: a change a visitor would notice gets one line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) (Added, Changed, Fixed), with the pull request number. Tests, tooling and refactors go under "Under the hood", or nowhere.
- **Cutting a release** (its own pull request, "Release x.y.z"): 1) translate what is missing (below, "Before a release"); 2) set `version` in `package.json` ([semantic versioning](https://semver.org/): a fix is a patch, a new feature a minor, a change that breaks saved data or addresses a major); 3) rename `[Unreleased]` in CHANGELOG.md to `[x.y.z] - date` and add the link at the bottom; 4) add the highlights (a handful of things a visitor would notice, not the whole list) to `src/utils/changelog.ts` as the newest entry, with their texts in every language: the "What's new" dialog opens by itself once for everyone who had an earlier version, and `src/utils/changelog.test.ts` fails if the entry, `package.json` and CHANGELOG.md disagree. A patch with nothing to say needs no entry (no dialog, then).
- **After it merges**: tag the merge commit and publish the release with that version's section of CHANGELOG.md as its notes: `git tag -a vX.Y.Z -m "vX.Y.Z" <commit> && git push origin vX.Y.Z`, then `gh release create vX.Y.Z --title vX.Y.Z --notes-file <the section>`. The tag does not deploy anything (the merge already did). Issues and pull requests that went into it get the `vX.Y.Z` milestone, which is then closed.
- The version is shown nowhere else than in the dialog ("Version x.y.z"); `__APP_VERSION__` (vite.config.ts, `src/utils/version.ts`) is where code reads it.

## Translations

The site picks its language from the browser's list of preferred languages (an exact match first, then the same language, then the next one in the list, then English). A choice made in the language menu is saved in `localStorage` (`language`) and wins from then on; "Match my browser's language" clears it. `<html lang>` and `dir` follow the language.

Messages live in `src/i18n/messages/<code>.json`, one flat file per language, with English (`en.json`) as the source. English is part of the app; the others are fetched the first time they are used (about 6 kB each compressed; the service worker saves them with the rest of the app, so every language works offline). The small message layer in `src/i18n` supports `{name}` values, plurals (`{count, plural, one {# season} other {# seasons}}`, with every form a language needs) and `<tag>` rich text, using the browser's `Intl`.

**Add or change a string**
1. Add the key to `en.json` only. English is the fallback: until a language has the key, the site shows the English text. Translating is done once, right before a release (below), not in every feature pull request.
2. In a component: `const { t } = useI18n();` then `t('some.key', { count })`. Never write visible text, `aria-label`, `alt` or `title` text in JSX: a test scans for it.
3. If you change the wording or the placeholders of an existing English message, delete its key from the other files (English is shown meanwhile) or update it there: a translation that no longer matches English fails the test.
4. `yarn test` checks that what the other languages have is valid (the same values, tags and plural forms as English, nothing empty), that no English key is unused, and that no text is hard-coded. A language may lack keys.

**Before a release**: `yarn i18n:missing` lists the messages each language lacks (`yarn i18n:missing --json` gives them with their English text, ready to translate from). Add them to every file, in the order of `en.json`, then run `yarn test:i18n`: it fails unless every language has exactly the keys of English and no sentence is still English. Do this in its own pull request before tagging.

**Add a language**: add a row to `src/i18n/locales.ts` (tag, its own name for itself, direction), a loader in `src/i18n/loaders.ts`, and `messages/<tag>.json` with every key of `en.json` (a new language is the exception to "English only": until it is complete, `yarn test:i18n` fails, so finish it before a release). For a right-to-left language, also look at every page in the browser: the layout uses logical CSS properties, but check anything new.

**Review wanted**: all eight non-English files were machine-translated. A native speaker should go through them, starting with the Terms of Service text.

## Known issues and limitations

- [#26](https://github.com/deuvarney/yet-another-tv-website/issues/26): in demo mode, **Popular** does not load after you scroll to the end of **Trending**.
- Demo mode only has what the snapshot holds: about 300 popular shows, with no episode trailers, and its data ages between deploys. Anything else says "That one isn't in the demo".
- Pages are built in the browser, so search engines index only the home and terms pages, and a deep link first goes through a 404 response and a redirect.
- Needs a TMDB key for live data, and TMDB's rate limits apply to that key.
- Tested in Chromium only. Not tested with screen readers. The translations are unreviewed (see Translations).
- Languages have no URLs of their own (GitHub Pages serves one file for every address), so search engines and link previews only see English.
- Open ideas and smaller issues are tracked in [GitHub issues](https://github.com/deuvarney/yet-another-tv-website/issues). Not tracked yet: a skip-to-content link, windowing very long lists, and image compression.

## Licence and credits

MIT, see [LICENSE](LICENSE). The vendored client in `src/modules/moviedb-promise-main` is `moviedb-promise` (MIT, see its own `LICENSE.md`),
based on `moviedb` by Dan Zajdband.

**This product uses the TMDB API but is not endorsed or certified by TMDB.** All show data, posters and backdrops come from [TMDB](https://www.themoviedb.org/).
The repository does not include a TMDB logo; if you add one, follow [TMDB's logo rules](https://www.themoviedb.org/about/logos-attribution).
