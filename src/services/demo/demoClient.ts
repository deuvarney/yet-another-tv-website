import type { MovieDb } from '@/services/theMovieDbApi';
import { DemoMissingError, fetchDemo, reportDemoMiss } from './demoData';

/**
 * Answers the few TMDB calls the app makes from the demo snapshot. It is shaped like the real client, so pages don't
 * need to know which one they got. Calls with no data in the snapshot reject with DemoMissingError (and the app shows a
 * "not part of the demo" notice).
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
        if (error instanceof DemoMissingError) { reportDemoMiss(file); }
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

async function searchTv(params: { query: string; page?: number }) {
    const query = normalize(params.query || '');
    const page = params.page || 1;
    const index = await demoFetch<DemoShow[]>('index.json');
    const tokens = query.split(' ').filter(Boolean);
    const matches = tokens.length
        ? index
            .map((show) => ({ show, score: scoreMatch(show, query, tokens) }))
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

async function snapshotList(kind: 'popular' | 'trending', page: number) {
    try {
        return await fetchDemo<DemoPage>(`${kind}/${page}.json`);
    } catch (error) {
        if (!(error instanceof DemoMissingError)) { throw error; }
        // Past the end of the snapshot (the app asks for the next page while scrolling)
        return neverSettles<DemoPage>();
    }
}

const demoApi = {
    tvPopular: (params: { page?: number } = {}) => snapshotList('popular', params.page || 1),
    trending: (params: { page?: number } = {}) => snapshotList('trending', params.page || 1),
    searchTv,
    genreTvList: () => demoFetch('genres.json'),
    tvInfo: (params: number | string | { id: number | string }) => demoFetch(`tv/${typeof params === 'object' ? params.id : params}.json`),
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
};

let client: MovieDb | undefined;

export function getDemoClient(): MovieDb {
    client ??= demoApi as unknown as MovieDb;
    return client;
}
