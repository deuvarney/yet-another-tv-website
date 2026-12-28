import { beforeEach, describe, expect, it, vi } from 'vitest';

/** A fake snapshot: file name (relative to demo-data/) -> JSON. Anything else is a 404. */
function serve(files: Record<string, unknown>) {
    const fetchMock = vi.fn(async (url: string) => {
        const file = String(url).split('/demo-data/')[1];
        return file in files
            ? new Response(JSON.stringify(files[file]), { status: 200 })
            : new Response('not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { pathname: '/show/1' } });
    return fetchMock;
}

/** What the list and search calls resolve to (the other calls are only compared with toEqual) */
interface Page { page: number; results: Array<{ id: number }>; total_pages: number; total_results: number }

// The demo modules keep caches at module level: load a fresh copy for every test
async function load() {
    vi.resetModules();
    const data = await import('./demoData');
    const { getDemoClient } = await import('./demoClient');
    return { data, client: getDemoClient() as unknown as Record<string, (...args: unknown[]) => Promise<Page>> };
}

beforeEach(() => { vi.restoreAllMocks(); });

describe('demo data files', () => {
    it('reads a file once and reuses the answer', async () => {
        const fetchMock = serve({ 'genres.json': { genres: [] } });
        const { data } = await load();
        await data.fetchDemo('genres.json');
        await data.fetchDemo('genres.json');
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][0]).toBe('/demo-data/genres.json');
    });
    it('rejects with DemoMissingError when the file is not there, and asks again next time', async () => {
        const fetchMock = serve({});
        const { data } = await load();
        await expect(data.fetchDemo('tv/9.json')).rejects.toBeInstanceOf(data.DemoMissingError);
        await expect(data.fetchDemo('tv/9.json')).rejects.toBeInstanceOf(data.DemoMissingError);
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    it('treats an HTML answer (a dev server fallback page) as missing, not as a crash', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html>', { status: 200 })));
        const { data } = await load();
        await expect(data.fetchDemo('meta.json')).rejects.toBeInstanceOf(data.DemoMissingError);
    });
    it('says "offline", not "missing", when the file could not be fetched and the browser has no connection', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
        vi.stubGlobal('window', { location: { pathname: '/show/9' } });
        vi.stubGlobal('navigator', { onLine: false });
        const { data, client } = await load();
        await expect(data.fetchDemo('tv/9.json')).rejects.toMatchObject({ reason: 'offline' });
        await expect(client.tvInfo(9)).rejects.toBeInstanceOf(data.DemoMissingError);
        expect(data.getLastDemoMiss()).toEqual({ file: 'tv/9.json', pathname: '/show/9', reason: 'offline' });
        // Online, a failed request is not blamed on the connection
        vi.stubGlobal('navigator', { onLine: true });
        await expect(data.fetchDemo('tv/10.json')).rejects.toMatchObject({ reason: 'missing' });
    });
    it('says there is no demo when the snapshot has no meta.json', async () => {
        serve({});
        const { data } = await load();
        await expect(data.loadDemoMeta()).resolves.toBeNull();
    });
    it('describes the snapshot when it has one', async () => {
        serve({ 'meta.json': { version: 1, generatedAt: '2026-12-01', showCount: 3, popularPages: 8, trendingPages: 4 } });
        const { data } = await load();
        await expect(data.loadDemoMeta()).resolves.toMatchObject({ showCount: 3, popularPages: 8 });
    });
    it('tells listeners which file was missing and where the visitor was', async () => {
        serve({});
        const { data, client } = await load();
        const listener = vi.fn();
        const unsubscribe = data.subscribeToDemoMisses(listener);
        await expect(client.tvInfo(404)).rejects.toBeInstanceOf(data.DemoMissingError);
        expect(listener).toHaveBeenCalledTimes(1);
        expect(data.getLastDemoMiss()).toEqual({ file: 'tv/404.json', pathname: '/show/1', reason: 'missing' });
        unsubscribe();
        await expect(client.tvInfo(405)).rejects.toBeDefined();
        expect(listener).toHaveBeenCalledTimes(1);
    });
});

describe('demo client: lists', () => {
    it('serves the snapshot pages, defaulting to page 1', async () => {
        serve({ 'popular/1.json': { page: 1, results: [{ id: 1 }] }, 'trending/2.json': { page: 2, results: [{ id: 2 }] } });
        const { client } = await load();
        await expect(client.tvPopular()).resolves.toMatchObject({ page: 1 });
        await expect(client.trending({ page: 2 })).resolves.toMatchObject({ page: 2 });
    });
    it('never answers for a page past the end of the snapshot, so infinite scroll stops asking', async () => {
        serve({});
        const { client } = await load();
        const outcome = await Promise.race([
            client.tvPopular({ page: 99 }).then(() => 'settled', () => 'settled'),
            new Promise((resolve) => setTimeout(() => resolve('still waiting'), 50)),
        ]);
        expect(outcome).toBe('still waiting');
    });
    it('rejects for a list page that could not be fetched offline, so the list can say so (it is not the end of the list)', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
        vi.stubGlobal('window', { location: { pathname: '/' } });
        vi.stubGlobal('navigator', { onLine: false });
        const { data, client } = await load();
        await expect(client.trending({ page: 2 })).rejects.toBeInstanceOf(data.DemoMissingError);
    });
    it('knows the end of the list from meta.json, without asking for a page that is not there', async () => {
        const fetchMock = serve({ 'meta.json': { version: 1, generatedAt: '2026-12-01', showCount: 3, popularPages: 1, trendingPages: 1 } });
        const { client } = await load();
        const outcome = await Promise.race([
            client.tvPopular({ page: 2 }).then(() => 'settled', () => 'settled'),
            new Promise((resolve) => setTimeout(() => resolve('still waiting'), 50)),
        ]);
        expect(outcome).toBe('still waiting');
        expect(fetchMock.mock.calls.map(([url]) => String(url)).some((url) => url.includes('popular/2.json'))).toBe(false);
    });
});

describe('demo client: search', () => {
    const BASE_INDEX = [
        { id: 1, name: 'The Bear', popularity: 50 },
        { id: 2, name: 'Bear Grylls: Mission Survive', popularity: 10 },
        { id: 3, name: 'Grizzly Bear Camp', popularity: 90 },
        { id: 4, name: 'Pokémon', popularity: 5 },
        { id: 5, name: 'Dark', original_name: 'Dark (Netflix)', popularity: 70 },
        { id: 6, name: 'Dark Matter', popularity: 20 },
        { id: 7, name: 'Darker Than Black', popularity: 99 },
        { id: 8, name: 'Unrelated', original_name: 'Der Bär', popularity: 1 },
    ];
    // Each test gets its own copy: some add shows
    let index: Array<{ id: number; name: string; original_name?: string; popularity: number }>;
    beforeEach(() => { index = [...BASE_INDEX]; });
    const search = async (query: string, page?: number) => {
        serve({ 'index.json': index });
        const { client } = await load();
        return client.searchTv({ query, page });
    };
    const ids = (response: { results: Array<{ id: number }> }) => response.results.map((show) => show.id);

    it('ranks an exact title, then a title that starts with the query, then one with the query at a word start', async () => {
        expect(ids(await search('dark'))).toEqual([5, 7, 6]);
        // "Bear Grylls..." starts with it; "Grizzly Bear Camp" and "The Bear" only have it at a word start
        expect(ids(await search('bear'))[0]).toBe(2);
    });
    it('breaks ties by popularity', async () => {
        // "Grizzly Bear Camp" (90) and "The Bear" (50) tie on relevance
        expect(ids(await search('bear'))).toEqual([2, 3, 1]);
        // "Darker Than Black" (99) and "Dark Matter" (20) both start with "dark"
        expect(ids(await search('dark')).slice(1)).toEqual([7, 6]);
    });
    it('ranks a match inside a word below a match at the start of a word, and the original title last', async () => {
        index.push({ id: 20, name: 'Moonbear', popularity: 100 }, { id: 21, name: 'Other', original_name: 'The Bear Necessities', popularity: 100 });
        expect(ids(await search('bear'))).toEqual([2, 3, 1, 20, 21]);
    });
    it('ignores case, accents and punctuation', async () => {
        expect(ids(await search('  POKEMON! '))).toEqual([4]);
        expect(ids(await search('the-bear'))).toEqual([1]);
    });
    it('matches every word of the query, in any order', async () => {
        expect(ids(await search('survive bear'))).toEqual([2]);
    });
    it('falls back to the original title', async () => {
        expect(ids(await search('der bar'))).toEqual([8]);
    });
    it('finds nothing for an empty or unmatched query', async () => {
        expect(await search('')).toMatchObject({ results: [], total_results: 0, total_pages: 1 });
        expect(await search('???')).toMatchObject({ results: [] });
        expect(await search('zzz')).toMatchObject({ results: [], total_results: 0 });
    });
    it('pages results 20 at a time', async () => {
        index.push(...Array.from({ length: 25 }, (_, i) => ({ id: 100 + i, name: `Zed ${i}`, popularity: 100 - i })));
        const first = await search('zed');
        const second = await search('zed', 2);
        expect(first.results).toHaveLength(20);
        expect(second.results).toHaveLength(5);
        expect(first).toMatchObject({ total_results: 25, total_pages: 2, page: 1 });
        expect(second.page).toBe(2);
    });
});

describe('demo client: details', () => {
    it('serves show, credits and season files', async () => {
        serve({
            'tv/7.json': { id: 7 },
            'tv/7/credits.json': { cast: [] },
            'tv/7/season/2.json': { season_number: 2 },
            'tv/7/season/2.images.json': { posters: [] },
        });
        const { client } = await load();
        await expect(client.tvInfo(7)).resolves.toEqual({ id: 7 });
        await expect(client.tvInfo({ id: '7' })).resolves.toEqual({ id: 7 });
        await expect(client.tvAggregateCredits({ id: 7 })).resolves.toEqual({ cast: [] });
        await expect(client.seasonInfo({ id: 7, season_number: 2 })).resolves.toEqual({ season_number: 2 });
        await expect(client.seasonImages({ id: 7, season_number: 2 })).resolves.toEqual({ posters: [] });
    });
    it('gives season videos when the snapshot has them, and "no videos" (not an error) when it is an older one', async () => {
        serve({ 'tv/7/season/1.videos.json': { results: [{ key: 'abc' }] } });
        const { client, data } = await load();
        const listener = vi.fn();
        data.subscribeToDemoMisses(listener);
        await expect(client.seasonVideos({ id: 7, season_number: 1 })).resolves.toEqual({ results: [{ key: 'abc' }] });
        await expect(client.seasonVideos({ id: 7, season_number: 2 })).resolves.toEqual({ results: [] });
        expect(listener).not.toHaveBeenCalled();
    });
    it('has no episode videos or stills, and an empty configuration', async () => {
        serve({});
        const { client } = await load();
        await expect(client.episodeVideos()).resolves.toEqual({ results: [] });
        await expect(client.episodeImages()).resolves.toEqual({ stills: [] });
        await expect(client.configuration()).resolves.toEqual({});
    });
});
