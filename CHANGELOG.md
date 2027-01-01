# Changelog

All notable changes to the site, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the version numbers follow [Semantic Versioning](https://semver.org/).
The site is deployed from `main` on every merge; a version is a tagged point in that history, with a GitHub release.
The short, translated list that visitors see in the site's "What's new" dialog is `src/utils/changelog.ts`; this file has the whole list.
How to cut a release: [README.md](README.md), "Releases".

## [Unreleased]

## [1.0.0] - 2026-12-31

The first release: the site as it stands after its rebuild. Numbers in brackets are pull requests.

### Added

- **Watchlist and calendar**: add a show to your watchlist from its page, and open the **Watchlist** link in the header to see the next episodes of your shows, as a list by day or as a two-week calendar grid. Cards have Remove and Undo, and the list is kept on your device. Shortcut: `g c` [#150, #152, #160]
- **Demo mode** with no API key: the site reads a saved TMDB snapshot (a few hundred popular shows, searchable, with season trailers), rebuilt weekly when needed [#19, #48, #130]. It comes with a **fixed example watchlist**, with episodes on different days, so the calendar is filled from the first visit; adding and removing are switched off there, and Settings says how to turn them on [#166, #167]
- **Installable and offline**: a service worker saves the app, and the pages you have opened stay available without a connection. A page, list, search or trailer that can't load says so where it would be, in plain words, not as an empty area [#63, #146]
- **Nine languages** (English, Spanish, Simplified Chinese, Hindi, Arabic, Brazilian Portuguese, French, German, Japanese), picked from your browser and switchable in the header, with Arabic laid out right to left. Show titles, descriptions, season and episode names and crew job titles follow the language as well [#68, #94, #100, #102]
- **Recent searches** (on your device, can be turned off) and **filters kept in the address**, so a filtered search can be shared or reopened [#151, #152]
- **Keyboard shortcuts**: `/` search, `?` the list, `g h` home, `g c` calendar, `[` and `]` previous and next episode, with a help dialog and a switch in Settings [#148, #158]
- **Calm mode** (Settings > Accessibility): stops everything that moves by itself; until you choose, it follows your device's reduce-motion setting [#60]
- **Home page**: Popular and Trending with infinite scroll and filters by country, language and genre (on by default); a fading backdrop mosaic of the listed shows; a wider **peek** panel when you rest the pointer on a poster [#79, #81, #106]
- **Show, season and episode pages**: details, cast and crew, a countdown to the next episode, an episode ratings heatmap (opt-in), season menus that show rating and airing state, the page's name in the header once you scroll past it, and Next and Previous episode [#46, #112, #114]
- Trailers and videos in YouTube's player, **off by default** because YouTube sets cookies
- App icons, link previews and search metadata [#61]; the Terms of Service page in the site's design [#74]; a "What's new" dialog and this changelog

### Changed

- New look: dark theme, glass header, animated poster cards, sliding tabs, design tokens for the colours [#2, #7, #65]
- Compact filter bars that fit on a phone, a Rating and Sort panel on the search page, and Next and Previous side by side on phones [#111, #115, #118]
- The search row tucks away on phones while you scroll down the home page [#141]
- Settings and the keyboard shortcuts dialog share one design [#158]

### Fixed

- Scrolling: no lag on a long home list (no blur on every poster, posters released when far away, the mosaic and backdrops driven by scroll-driven animations), posters appear straight away after scrolling far and back [#80, #83, #121, #122, #132, #143]
- Right-to-left layouts: the cast carousel, the language menu and the episode pager [#77, #131, #144]
- The recent searches panel that would not close, and a search box that kept its text after going home [#157]
- The demo banner being cut off on show pages, and the "end of the demo list" notice being see-through [#25, #145]
- Popular could not be opened after reaching the end of Trending; a phone turning to landscape took a moment to follow; undated seasons and Specials were labelled "Upcoming" [#75, #104, #117, #119]
- The episode count under a cast member looked like a link but wasn't [#107]
- The favicon under the site's base path [#49]

### Under the hood

- Vite 8, React 19, Tailwind CSS 4, TypeScript 6, ESLint 10 and Node 26 [#4, #5, #6, #70]
- Tests and checks: Vitest unit tests, Playwright browser tests on a fictional snapshot, an axe scan of every page, Storybook stories that run as tests, and Lighthouse limits in CI; deploys only after CI passes [#51, #52, #53, #60, #62, #67]
- An audit of every feature against the offline and demo rule, kept in `docs/offline-audit.md` [#103, #142]

[Unreleased]: https://github.com/deuvarney/yet-another-tv-website/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/deuvarney/yet-another-tv-website/releases/tag/v1.0.0
