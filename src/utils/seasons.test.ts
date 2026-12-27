import { describe, expect, it } from 'vitest';
import { seasonMeta, seasonState } from './seasons';

const now = new Date('2026-06-15T12:00:00Z').getTime();

describe('seasonState', () => {
    it('is nothing for a season that has aired and is not the one still running', () => {
        expect(seasonState({ air_date: '2024-03-01', season_number: 1 }, { season_number: 2 }, now)).toBeUndefined();
    });

    it('is upcoming for a season whose date is still ahead', () => {
        expect(seasonState({ air_date: '2026-09-01', season_number: 3 }, { season_number: 3 }, now)).toBe('upcoming');
    });

    it('is upcoming for a season with no date and no rating yet', () => {
        expect(seasonState({ air_date: null, season_number: 4 }, undefined, now)).toBe('upcoming');
        expect(seasonState({ season_number: 4, vote_average: 0 }, undefined, now)).toBe('upcoming');
    });

    it('is upcoming for a season with no date, no rating and episodes (announced seasons list their episodes too)', () => {
        expect(seasonState({ air_date: null, season_number: 4, episode_count: 8, vote_average: 0 }, undefined, now)).toBe('upcoming');
    });

    it('is nothing for a season with no date but a rating: it has clearly aired', () => {
        expect(seasonState({ air_date: null, season_number: 4, vote_average: 7.3 }, undefined, now)).toBeUndefined();
        expect(seasonState({ season_number: 4, vote_average: 7.3 }, { season_number: 5 }, now)).toBeUndefined();
    });

    it('is airing for a rated season with no date that holds the next episode', () => {
        expect(seasonState({ air_date: null, season_number: 4, vote_average: 7.3 }, { season_number: 4 }, now)).toBe('airing');
    });

    it('is upcoming for an unrated season with no date that holds the next episode (its premiere is still ahead)', () => {
        expect(seasonState({ air_date: null, season_number: 4, vote_average: 0 }, { season_number: 4 }, now)).toBe('upcoming');
    });

    it('is upcoming for a future date even when the season has a rating', () => {
        expect(seasonState({ air_date: '2026-09-01', season_number: 3, vote_average: 8 }, undefined, now)).toBe('upcoming');
    });

    it('is never upcoming for Specials (season 0), whatever its date or rating', () => {
        expect(seasonState({ air_date: null, season_number: 0 }, undefined, now)).toBeUndefined();
        expect(seasonState({ air_date: null, season_number: 0, vote_average: 0, episode_count: 4 }, undefined, now)).toBeUndefined();
        expect(seasonState({ air_date: '2026-09-01', season_number: 0 }, undefined, now)).toBeUndefined();
        expect(seasonState({ air_date: null, season_number: 0, vote_average: 0 }, { season_number: 0 }, now)).toBeUndefined();
    });

    it('still lets Specials that have aired and hold the next episode be airing', () => {
        expect(seasonState({ air_date: '2026-03-01', season_number: 0 }, { season_number: 0 }, now)).toBe('airing');
    });

    it('is airing for an aired season that holds the next episode', () => {
        expect(seasonState({ air_date: '2026-03-01', season_number: 2 }, { season_number: 2 }, now)).toBe('airing');
    });

    it('is nothing for an aired season when the show has no next episode', () => {
        expect(seasonState({ air_date: '2026-03-01', season_number: 2 }, undefined, now)).toBeUndefined();
        expect(seasonState({ air_date: '2026-03-01', season_number: 2 }, null, now)).toBeUndefined();
    });
});

describe('seasonMeta', () => {
    const t = (key: 'season.episodeCount', params: { count: number }) => `${key}:${params.count}`;
    const formatRating = (value: number) => value.toFixed(1);

    it('joins episodes, year and rating', () => {
        expect(seasonMeta({ episode_count: 10, air_date: '2021-05-02', vote_average: 8.14 }, t, formatRating)).toBe('season.episodeCount:10 · 2021 · ★ 8.1');
    });

    it('leaves out what is missing', () => {
        expect(seasonMeta({ air_date: '2021-05-02', vote_average: 0 }, t, formatRating)).toBe('2021');
        expect(seasonMeta({}, t, formatRating)).toBe('');
    });
});
