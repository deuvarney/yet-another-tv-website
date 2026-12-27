import { describe, expect, it } from 'vitest';
import type { AggregateCreditsResponse } from '@/modules/moviedb-promise-main/src';
import { jobLabel, keyCrew, splitCast } from './credits';
import { LOCALES, type LocaleCode } from '@/i18n/locales';

// The tests only fill in the fields the helpers read
const credits = (value: object) => value as AggregateCreditsResponse;

describe('splitCast', () => {
    const cast = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: `Actor ${i + 1}`, profile_path: null, total_episode_count: 10 - i, roles: [{ character: `Role ${i + 1}` }] }));

    it('keeps billing order: the featured people first, then everyone else', () => {
        const { featured, rest } = splitCast(credits({ cast }), 3);
        expect(featured.map((p) => p.id)).toEqual([1, 2, 3]);
        expect(rest.map((p) => p.id)).toEqual([4, 5, 6, 7, 8, 9, 10]);
        expect(featured[0]).toMatchObject({ name: 'Actor 1', character: 'Role 1', episodeCount: 10 });
    });
    it('caps the total length', () => {
        const { featured, rest } = splitCast(credits({ cast }), 3, 5);
        expect(featured.length + rest.length).toBe(5);
    });
    it('shows at most two characters and counts the rest, without repeats', () => {
        const person = { id: 1, name: 'A', roles: [{ character: 'X' }, { character: 'X' }, { character: 'Y' }, { character: 'Z' }, { character: 'W' }, { character: '' }] };
        expect(splitCast(credits({ cast: [person] }), 1).featured[0].character).toBe('X / Y +2');
    });
    it('copes with no cast at all', () => {
        expect(splitCast(credits({}), 5)).toEqual({ featured: [], rest: [] });
    });
});

describe('keyCrew', () => {
    const person = (id: number, name: string, jobs: Array<[string, number]>) => ({ id, name, profile_path: null, jobs: jobs.map(([job, episode_count]) => ({ job, episode_count })) });

    it('lists one entry per person, under their most prominent job', () => {
        const crew = [person(1, 'Ann', [['Writer', 30], ['Creator', 1]])];
        expect(keyCrew(credits({ crew }))).toEqual([{ id: 1, name: 'Ann', profile_path: null, job: 'Creator', episodeCount: 1 }]);
    });
    it('within the same job, uses the one with the most episodes', () => {
        const crew = [person(1, 'Ann', [['Director', 2], ['Director', 9]])];
        expect(keyCrew(credits({ crew }))[0].episodeCount).toBe(9);
    });
    it('ignores jobs that are not key roles', () => {
        const crew = [person(1, 'Gaffer Gus', [['Gaffer', 50]]), person(2, 'Dee', [['Director', 3]])];
        expect(keyCrew(credits({ crew })).map((p) => p.name)).toEqual(['Dee']);
    });
    it('puts the busiest people first, then the more prominent job', () => {
        const crew = [person(1, 'Few', [['Creator', 2]]), person(2, 'Many', [['Writer', 20]]), person(3, 'Mid', [['Director', 20]])];
        // Many and Mid tie on episodes: Director outranks Writer
        expect(keyCrew(credits({ crew })).map((p) => p.name)).toEqual(['Mid', 'Many', 'Few']);
    });
    it('skips excluded people (e.g. already shown elsewhere), and limits the length', () => {
        const crew = [person(1, 'A', [['Director', 5]]), person(2, 'B', [['Director', 4]]), person(3, 'C', [['Director', 3]])];
        expect(keyCrew(credits({ crew }), 12, [1]).map((p) => p.id)).toEqual([2, 3]);
        expect(keyCrew(credits({ crew }), 1).map((p) => p.id)).toEqual([1]);
    });
});

describe('jobLabel', () => {
    const t = (key: string) => `[${key}]`;

    it('translates the jobs the site shows', () => {
        expect(jobLabel('Director', t)).toBe('[job.director]');
        expect(jobLabel('Original Music Composer', t)).toBe('[job.composer]');
        expect(jobLabel('Director of Photography', t)).toBe('[job.cinematographer]');
    });

    it('gives a job it does not know as TMDB wrote it, and nothing for no job', () => {
        expect(jobLabel('Best Boy', t)).toBe('Best Boy');
        expect(jobLabel(undefined, t)).toBe('');
    });

    it('has a text in every language for every job the crew list picks', async () => {
        const jobs = ['Creator', 'Showrunner', 'Executive Producer', 'Director', 'Writer', 'Screenplay', 'Original Music Composer', 'Director of Photography'];
        for (const { code } of LOCALES) {
            const messages = (await import(`../i18n/messages/${code as LocaleCode}.json`)).default as Record<string, string>;
            const texts = jobs.map((job) => jobLabel(job, (key) => messages[key] ?? ''));
            expect(texts.every(Boolean), code).toBe(true);
            // English keeps TMDB's own words, so nothing changes for English visitors
            if (code === 'en') { expect(texts).toEqual(jobs); }
        }
    });
});
