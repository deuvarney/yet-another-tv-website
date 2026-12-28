#!/usr/bin/env node
/**
 * Builds the snapshot of TMDB data that powers the site's demo mode (what visitors without an API key see).
 *
 *   TMDB_API_KEY=... node scripts/buildDemoData.mjs [outputDir]      (default: public/demo-data)
 *
 * The output is NOT committed: the deploy workflow runs this before `vite build`, so the snapshot is regenerated on every
 * deploy and always matches what the app reads (src/services/demo). If you add a feature that needs another TMDB endpoint,
 * add it here and to src/services/demo/demoClient.ts. Images are not saved: the TMDB image CDN needs no key.
 */
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { LOCALE_MATCH, pickTranslation } from './translations.mjs';
import { pickDemoWatchlist } from './demoWatchlist.mjs';

const API = 'https://api.themoviedb.org/3';
const KEY = process.env.TMDB_API_KEY;
const FINAL_OUT = path.resolve(process.argv[2] || 'public/demo-data');
// Built next to the final folder and moved into place only when everything succeeded, so a failed run (a TMDB outage) can't
// leave a half-finished snapshot behind for the build or the build cache to pick up
const OUT = `${FINAL_OUT}.building`;

const POPULAR_PAGES = 8;       // 20 shows a page
const TRENDING_PAGES = 4;
const MAX_SHOWS = 300;         // shows that get full detail pages (and are searchable)
const SEARCH_SEEDS_PER_TERM = 4;
const FULL_SEASON_LIMIT = 12;  // shows with more seasons keep only the first and the latest few
const MAX_EPISODES_PER_SEASON = 50; // daily shows have "seasons" of hundreds of episodes
const MAX_VIDEOS_PER_SEASON = 12;
const CONCURRENCY = 8;

// Search terms whose top results are added to the demo, so common searches find something.
const SEARCH_SEEDS = [
    'office', 'breaking', 'game', 'star', 'love', 'house', 'doctor', 'crime', 'family', 'friends', 'the', 'new', 'war', 'life',
    'dragon', 'money', 'time', 'night', 'black', 'dark', 'girl', 'boys', 'detective', 'police', 'school', 'high', 'big', 'anime',
    'simpsons', 'stranger', 'witcher', 'last', 'bear', 'ted', 'mandalorian', 'squid', 'wednesday', 'sherlock', 'bad', 'south park',
];

if (!KEY) {
    console.error('TMDB_API_KEY is not set: skipping demo data (the site will fall back to the "add an API key" page).');
    process.exit(0);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function tmdb(pathname, params = {}, attempt = 0) {
    const url = new URL(`${API}/${pathname}`);
    url.searchParams.set('api_key', KEY);
    url.searchParams.set('language', 'en-US');
    Object.entries(params).forEach(([name, value]) => url.searchParams.set(name, String(value)));
    try {
        const response = await fetch(url);
        if (response.status === 404) { return null; }
        if (response.status === 429 || response.status >= 500) { throw new Error(`HTTP ${response.status}`); }
        if (!response.ok) { throw new Error(`HTTP ${response.status} for ${pathname}`); } // the key is in the URL: never print it
        return await response.json();
    } catch (error) {
        if (attempt >= 4) { throw new Error(`${pathname}: ${error.message}`); }
        await sleep(600 * (attempt + 1));
        return tmdb(pathname, params, attempt + 1);
    }
}

async function mapLimit(items, limit, fn) {
    const results = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            results[index] = await fn(items[index], index);
        }
    }));
    return results;
}

async function write(file, data) {
    const target = path.join(OUT, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(data));
}

const pick = (object, fields) => Object.fromEntries(fields.filter((field) => object[field] !== undefined).map((field) => [field, object[field]]));

// Only what the UI reads from a list item: keeps the snapshot (and the search index) small
const SUMMARY_FIELDS = ['id', 'name', 'original_name', 'overview', 'poster_path', 'backdrop_path', 'genre_ids', 'first_air_date', 'original_language', 'origin_country', 'popularity', 'vote_average', 'vote_count', 'media_type'];
const summarize = (show) => pick(show, SUMMARY_FIELDS);

console.log(`Building demo data into ${FINAL_OUT}`);
await rm(OUT, { recursive: true, force: true });

const summaries = new Map(); // id -> list item, in priority order
const remember = (show) => { if (show?.id && !summaries.has(show.id)) { summaries.set(show.id, summarize(show)); } };

// Lists
const pageNumbers = (count) => Array.from({ length: count }, (_, index) => index + 1);
const popularPages = await mapLimit(pageNumbers(POPULAR_PAGES), CONCURRENCY, (page) => tmdb('tv/popular', { page }));
const trendingPages = await mapLimit(pageNumbers(TRENDING_PAGES), CONCURRENCY, (page) => tmdb('trending/tv/day', { page }));

for (const [index, page] of popularPages.entries()) {
    await write(`popular/${index + 1}.json`, { page: index + 1, total_pages: POPULAR_PAGES, total_results: POPULAR_PAGES * 20, results: page.results.map(summarize) });
    page.results.forEach(remember);
}
for (const [index, page] of trendingPages.entries()) {
    await write(`trending/${index + 1}.json`, { page: index + 1, total_pages: TRENDING_PAGES, total_results: TRENDING_PAGES * 20, results: page.results.map(summarize) });
    page.results.forEach(remember);
}
await write('genres.json', await tmdb('genre/tv/list'));

// Search seeds (so the demo can answer common searches)
const seedResults = await mapLimit(SEARCH_SEEDS, CONCURRENCY, (query) => tmdb('search/tv', { query }));
for (const response of seedResults) {
    (response?.results || [])
        .filter((show) => show.poster_path)
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, SEARCH_SEEDS_PER_TERM)
        .forEach(remember);
}

const shows = [...summaries.values()].slice(0, MAX_SHOWS);
console.log(`${shows.length} shows (${summaries.size} found, capped at ${MAX_SHOWS})`);

// Search index: the shows that have detail pages, so a search result is never a dead end
await write('index.json', shows);

// What each show is called, and how it is described, in the site's other languages (translations/<language>.json, by show id).
// The translations come with the show's details request (append_to_response), so they cost no extra requests.
const translationFiles = Object.fromEntries(Object.keys(LOCALE_MATCH).map((locale) => [locale, {}]));

// Per-show details
let requests = 0;
const watchlistCandidates = new Map(); // id -> { id, name, next }: what the demo's example watchlist is picked from
await mapLimit(shows, CONCURRENCY, async (summary) => {
    const info = await tmdb(`tv/${summary.id}`, { append_to_response: 'translations' });
    if (!info) { return; }
    requests++;
    for (const locale of Object.keys(translationFiles)) {
        const picked = pickTranslation(info.translations?.translations, locale, info);
        if (picked) { translationFiles[locale][summary.id] = picked; }
    }
    delete info.translations;
    watchlistCandidates.set(summary.id, { id: summary.id, name: info.name, next: info.next_episode_to_air?.air_date || undefined });
    info.production_companies = (info.production_companies || []).slice(0, 6).map((company) => pick(company, ['id', 'name', 'logo_path', 'origin_country']));
    info.spoken_languages = (info.spoken_languages || []).slice(0, 6);
    delete info.production_countries;
    await write(`tv/${summary.id}.json`, info);

    const credits = await tmdb(`tv/${summary.id}/aggregate_credits`);
    // Cast (top 30, up to two roles each, with episode counts) and the crew the show page features (see src/utils/credits.ts)
    const KEY_JOBS = ['Creator', 'Showrunner', 'Executive Producer', 'Director', 'Writer', 'Screenplay', 'Original Music Composer', 'Director of Photography'];
    await write(`tv/${summary.id}/credits.json`, {
        id: summary.id,
        cast: (credits?.cast || []).slice(0, 30).map((person) => ({
            id: person.id, name: person.name, profile_path: person.profile_path, order: person.order, total_episode_count: person.total_episode_count,
            roles: (person.roles || []).slice(0, 3).map((role) => ({ character: role.character, episode_count: role.episode_count })),
        })),
        crew: (credits?.crew || [])
            .map((person) => ({
                id: person.id, name: person.name, profile_path: person.profile_path,
                jobs: (person.jobs || []).filter((job) => KEY_JOBS.includes(job.job)).map((job) => ({ job: job.job, episode_count: job.episode_count })),
            }))
            .filter((person) => person.jobs.length)
            .sort((a, b) => Math.max(...b.jobs.map((job) => job.episode_count || 0)) - Math.max(...a.jobs.map((job) => job.episode_count || 0)))
            .slice(0, 24),
    });

    const wanted = (info.seasons || []).map((season) => season.season_number).filter((number) => number > 0);
    const seasonNumbers = wanted.length <= FULL_SEASON_LIMIT ? wanted : [...new Set([wanted[0], ...wanted.slice(-4)])];
    for (const seasonNumber of seasonNumbers) {
        // Season videos ride along on the season request (append_to_response), so they cost no extra request
        const season = await tmdb(`tv/${summary.id}/season/${seasonNumber}`, { append_to_response: 'videos' });
        if (!season) { continue; }
        requests++;
        const videos = season.videos;
        delete season.videos;
        season.episodes = (season.episodes || []).slice(0, MAX_EPISODES_PER_SEASON).map((episode) => ({
            ...pick(episode, ['id', 'name', 'overview', 'air_date', 'episode_number', 'season_number', 'still_path', 'runtime', 'vote_average', 'vote_count', 'production_code']),
            guest_stars: (episode.guest_stars || []).slice(0, 6).map((person) => pick(person, ['id', 'name', 'profile_path', 'character', 'order'])),
            crew: (episode.crew || []).filter((person) => ['Director', 'Writer', 'Screenplay', 'Creator'].includes(person.job)).slice(0, 6)
                .map((person) => pick(person, ['id', 'name', 'profile_path', 'job'])),
        }));
        delete season._id;
        await write(`tv/${summary.id}/season/${seasonNumber}.json`, season);

        // Trailers and clips (the Trailers & videos setting). The page only plays English YouTube videos, so only those are kept.
        // Episode videos are not in the snapshot: they would cost one request per episode, and TMDB has few of them.
        await write(`tv/${summary.id}/season/${seasonNumber}.videos.json`, {
            id: season.id,
            results: (videos?.results || [])
                .filter((video) => video.site === 'YouTube' && video.iso_639_1 === 'en' && video.key)
                .slice(0, MAX_VIDEOS_PER_SEASON)
                .map((video) => pick(video, ['key', 'name', 'type', 'site', 'iso_639_1', 'official', 'published_at'])),
        });

        // The season page's rotating poster carousel (English posters only, like the page)
        const images = await tmdb(`tv/${summary.id}/season/${seasonNumber}/images`, { include_image_language: 'en' });
        await write(`tv/${summary.id}/season/${seasonNumber}.images.json`, {
            id: season.id,
            posters: (images?.posters || []).slice(0, 12).map((poster) => pick(poster, ['file_path', 'iso_639_1', 'width', 'height', 'vote_average'])),
        });
    }
});

for (const [locale, translations] of Object.entries(translationFiles)) {
    await write(`translations/${locale}.json`, translations);
    console.log(`  ${locale}: ${Object.keys(translations).length} shows translated`);
}

// The demo's example watchlist: shows with an episode coming up, on different days (the calendar then has something to show on several days), in the order of the lists.
// Changing scripts/demoWatchlist.mjs? Edit this comment too: the snapshot's cache key hashes this file only, so the old snapshot would be reused until the week turns (picker revision: spread over days)
const generatedAt = new Date().toISOString();
const demoWatchlist = pickDemoWatchlist(shows.map((show) => watchlistCandidates.get(show.id)).filter(Boolean), generatedAt.slice(0, 10));
await write('watchlist.json', { shows: demoWatchlist });
console.log(`  demo watchlist: ${demoWatchlist.map((show) => show.name).join(', ')}`);

await write('meta.json', {
    version: 1,
    generatedAt,
    showCount: shows.length,
    popularPages: POPULAR_PAGES,
    trendingPages: TRENDING_PAGES,
});
await rm(FINAL_OUT, { recursive: true, force: true });
await rename(OUT, FINAL_OUT);
console.log(`Done: ${requests} detail requests.`);
