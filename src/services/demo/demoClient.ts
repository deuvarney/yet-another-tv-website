import type { MovieDb } from '@/services/theMovieDbApi';
import type { LocaleCode } from '@/i18n/locales';
import { tagLanguage, tmdbLanguage } from '@/services/tmdbLanguage';
import { DemoMissingError, fetchDemo, loadDemoMeta, reportDemoMiss } from './demoData';
import { loadDemoTranslations, translated, type DemoTranslations } from './demoTranslations';

/**
 * Answers the few TMDB calls the app makes from the demo snapshot. It is shaped like the real client, so pages don't
 * need to know which one they got. Calls with no data in the snapshot reject with DemoMissingError (and the app shows a
 * "not part of the demo" notice).
 *
 * The snapshot is in English; the titles and descriptions of its shows are also kept in each language of the site
 * (translations/<language>.json) and put over the English ones here, for the lists, search and the show page. Seasons and episodes
 * stay in English in the demo.
 */

const PAGE_SIZE = 20;

interface DemoShow { id: number; name: string; original_name?: string; popularity?: number }
interface DemoPage { page: number; total_pages: number; total_results: number; results: DemoShow[] }

// Never settles: used past the last snapshot page so infinite scroll stops asking, instead of looping on empty pages
const neverSettles = <T>() => new Promise<T>(() => { /* intentionally pending */ });

async function demoFetch<T>(file: string): Promise<T> {
    try {
        return await fetchDemo<T>(file);
    } catch (error) {
        if (error instanceof DemoMissingError) { reportDemoMiss(file, error.reason); }
        throw error;
    }
}

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function scoreMatch(show: DemoShow, query: string, tokens: string[]): number {
    const name = normalize(show.name);
    const original = normalize(show.original_name || '');
    const words = name.split(' ');
    let score = 0;
    if (name === query) { score = 100; }
    else if (name.startsWith(query)) { score = 80; }
    else if (tokens.every((token) => name.includes(token))) { score = words.some((word) => word.startsWith(tokens[0])) ? 60 : 45; }
    else if (original.includes(query)) { score = 30; }
    return score;
}

async function searchTv(params: { query: string; page?: number }, translations: DemoTranslations) {
    const query = normalize(params.query || '');
    const page = params.page || 1;
    const index = await demoFetch<DemoShow[]>('index.json');
    const tokens = query.split(' ').filter(Boolean);
    const matches = tokens.length
        ? index
            // Searching in a language matches the translated title as well as the English one
            .map((show) => ({ show: translated(show, translations), score: Math.max(scoreMatch(show, query, tokens), scoreMatch(translated(show, translations), query, tokens)) }))
            .filter((match) => match.score > 0)
            .sort((a, b) => b.score - a.score || (b.show.popularity || 0) - (a.show.popularity || 0))
            .map((match) => match.show)
        : [];
    return {
        page,
        results: matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
        total_pages: Math.max(1, Math.ceil(matches.length / PAGE_SIZE)),
        total_results: matches.length,
    };
}

async function snapshotList(kind: 'popular' | 'trending', page: number, translations: DemoTranslations) {
    // The snapshot says how many pages it has: past them the list is over (no request: offline, it would look like a failure)
    const meta = await loadDemoMeta();
    if (meta && page > (kind === 'popular' ? meta.popularPages : meta.trendingPages)) { return neverSettles<DemoPage>(); }
    try {
        const list = await fetchDemo<DemoPage>(`${kind}/${page}.json`);
        return { ...list, results: list.results.map((show) => translated(show, translations)) };
    } catch (error) {
        if (!(error instanceof DemoMissingError)) { throw error; }
        // No connection: the page was not saved on this device, which is not the end of the list (the list shows a notice and retries)
        if (error.reason === 'offline') { throw error; }
        // Past the end of the snapshot (the app asks for the next page while scrolling)
        return neverSettles<DemoPage>();
    }
}

const createDemoApi = (locale: LocaleCode) => ({
    tvPopular: async (params: { page?: number } = {}) => snapshotList('popular', params.page || 1, await loadDemoTranslations(locale)),
    trending: async (params: { page?: number } = {}) => snapshotList('trending', params.page || 1, await loadDemoTranslations(locale)),
    searchTv: async (params: { query: string; page?: number }) => searchTv(params, await loadDemoTranslations(locale)),
    genreTvList: () => demoFetch('genres.json'),
    tvInfo: async (params: number | string | { id: number | string }) =>
        translated(await demoFetch<{ id: number }>(`tv/${typeof params === 'object' ? params.id : params}.json`), await loadDemoTranslations(locale)),
    tvAggregateCredits: (params: { id: number | string }) => demoFetch(`tv/${params.id}/credits.json`),
    seasonInfo: (params: { id: number | string; season_number: number }) => demoFetch(`tv/${params.id}/season/${params.season_number}.json`),
    seasonImages: (params: { id: number | string; season_number: number }) => demoFetch(`tv/${params.id}/season/${params.season_number}.images.json`),
    // Season trailers are in the snapshot; a missing file (an older snapshot) just means no videos, not a "not in the demo" notice
    seasonVideos: (params: { id: number | string; season_number: number }) =>
        fetchDemo(`tv/${params.id}/season/${params.season_number}.videos.json`).catch(() => ({ results: [] })),
    // Episode trailers aren't: that would be one request per episode at build time
    episodeVideos: () => Promise.resolve({ results: [] }),
    episodeImages: () => Promise.resolve({ stills: [] }),
    configuration: () => Promise.resolve({}),
});

const clients = new Map<LocaleCode, MovieDb>();

/** The demo "client" for a language of the site (one each, so the pages' effects run again when the language changes) */
export function getDemoClient(locale: LocaleCode = 'en'): MovieDb {
    let client = clients.get(locale);
    if (!client) {
        client = tagLanguage(createDemoApi(locale) as unknown as MovieDb, tmdbLanguage(locale));
        clients.set(locale, client);
    }
    return client;
}
