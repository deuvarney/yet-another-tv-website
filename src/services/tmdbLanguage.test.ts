import { describe, expect, it, vi } from 'vitest';
import type { MovieDb } from '@/services/theMovieDbApi';
import { LOCALES } from '@/i18n/locales';
import { fillBlanks, languageOf, TMDB_ENGLISH, TMDB_LANGUAGE, tmdbLanguage, withContentLanguage } from './tmdbLanguage';

/** A stand-in for the TMDB client that answers by the language it was asked for, and remembers what it was asked */
function fakeClient(answers: Record<string, Record<string, unknown>>) {
    const calls: { method: string; params: Record<string, unknown> }[] = [];
    const answer = (method: string) => vi.fn(async (params: Record<string, unknown> = {}) => {
        calls.push({ method, params });
        return answers[String(params.language ?? TMDB_ENGLISH)] ?? {};
    });
    const client = { tvPopular: answer('tvPopular'), trending: answer('trending'), searchTv: answer('searchTv'), tvInfo: answer('tvInfo'), seasonInfo: answer('seasonInfo'), tvAggregateCredits: answer('tvAggregateCredits') };
    return { client: client as unknown as MovieDb, calls };
}

describe('tmdbLanguage', () => {
    it('has a TMDB language for every language of the site', () => {
        expect(Object.keys(TMDB_LANGUAGE).sort()).toEqual(LOCALES.map((locale) => locale.code).sort());
        expect(tmdbLanguage('de')).toBe('de-DE');
        expect(tmdbLanguage('zh-Hans')).toBe('zh-CN');
        expect(tmdbLanguage('en')).toBe(TMDB_ENGLISH);
    });
});

describe('fillBlanks', () => {
    it('takes only the blank fields from the English version', () => {
        expect(fillBlanks({ name: 'Nacht', overview: '' }, { name: 'Night', overview: 'English text', tagline: 'Tag' }))
            .toEqual({ name: 'Nacht', overview: 'English text', tagline: 'Tag' });
    });
    it('leaves the text alone with nothing to fill from', () => {
        expect(fillBlanks({ overview: '' }, undefined)).toEqual({ overview: '' });
    });
});

describe('withContentLanguage', () => {
    it('adds the language to the lists and to search, keeping the caller\'s other parameters', async () => {
        const { client, calls } = fakeClient({});
        const german = withContentLanguage(client, 'de-DE');
        await german.tvPopular({ page: 2 });
        await german.trending({ page: 3, media_type: 'tv', time_window: 'day' } as never);
        await german.searchTv({ query: 'nacht' });
        expect(calls.map((call) => [call.method, call.params.language, call.params.page ?? call.params.query])).toEqual([
            ['tvPopular', 'de-DE', 2], ['trending', 'de-DE', 3], ['searchTv', 'de-DE', 'nacht'],
        ]);
        expect(languageOf(german)).toBe('de-DE');
    });

    it('lets a call that names its own language keep it', async () => {
        const { client, calls } = fakeClient({});
        await withContentLanguage(client, 'de-DE').tvPopular({ page: 1, language: 'en-US' });
        expect(calls[0].params.language).toBe('en-US');
    });

    it('asks English for what the language has no translation of (TMDB does not fall back)', async () => {
        const { client, calls } = fakeClient({ 'de-DE': { id: 1, name: 'Die Nachtschicht', overview: '', tagline: '' }, 'en-US': { id: 1, name: 'Night Shift', overview: 'A bakery at night.', tagline: 'Open late' } });
        const show = await withContentLanguage(client, 'de-DE').tvInfo({ id: 1 }) as { name: string; overview: string; tagline: string };
        expect(show).toMatchObject({ name: 'Die Nachtschicht', overview: 'A bakery at night.', tagline: 'Open late' });
        expect(calls.map((call) => call.params.language)).toEqual(['de-DE', 'en-US']);
    });

    it('does not ask twice when the translation is there', async () => {
        const { client, calls } = fakeClient({ 'de-DE': { id: 1, overview: 'Eine Bäckerei bei Nacht.' } });
        await withContentLanguage(client, 'de-DE').tvInfo(1 as never);
        expect(calls).toHaveLength(1);
        expect(calls[0].params).toMatchObject({ id: 1, language: 'de-DE' });
    });

    it('fills a season\'s blank episode descriptions from English, matching episodes by number', async () => {
        const { client } = fakeClient({
            'de-DE': { overview: 'Staffel', episodes: [{ episode_number: 1, name: 'Folge Eins', overview: '' }, { episode_number: 2, name: 'Folge Zwei', overview: 'Zwei' }] },
            'en-US': { overview: 'Season', episodes: [{ episode_number: 1, name: 'One', overview: 'English one' }, { episode_number: 2, name: 'Two', overview: 'English two' }] },
        });
        const season = await withContentLanguage(client, 'de-DE').seasonInfo({ id: 1, season_number: 1 }) as { episodes: { name: string; overview: string }[] };
        expect(season.episodes).toEqual([{ episode_number: 1, name: 'Folge Eins', overview: 'English one' }, { episode_number: 2, name: 'Folge Zwei', overview: 'Zwei' }]);
    });

    it('keeps the translated answer when the English request fails', async () => {
        const { client } = fakeClient({ 'de-DE': { id: 1, name: 'Die Nachtschicht', overview: '' } });
        (client as unknown as { tvInfo: ReturnType<typeof vi.fn> }).tvInfo = vi.fn(async (params: { language: string }) => {
            if (params.language === TMDB_ENGLISH) { throw new Error('offline'); }
            return { id: 1, name: 'Die Nachtschicht', overview: '' };
        });
        await expect(withContentLanguage(client, 'de-DE').tvInfo({ id: 1 })).resolves.toMatchObject({ name: 'Die Nachtschicht' });
    });

    it('leaves cast, trailers and other calls alone, and English requests unchanged', async () => {
        const { client, calls } = fakeClient({});
        const german = withContentLanguage(client, 'de-DE');
        await german.tvAggregateCredits({ id: 1 });
        expect(calls[0].params).toEqual({ id: 1 });
        const english = withContentLanguage(client, TMDB_ENGLISH);
        await english.tvPopular({ page: 1 });
        expect(calls[1].params).toEqual({ page: 1 });
    });
});
