import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addToWatchlist, MAX_WATCHLIST, readWatchlist, removeFromWatchlist } from './watchlist';
import { CALENDAR_DAYS, groupByDay, upcomingEpisode } from './calendar';

describe('watchlist', () => {
    it('adds a show once, oldest first', () => {
        const one = addToWatchlist([], { id: 1, name: 'A' });
        expect(addToWatchlist(one, { id: 2, name: 'B' })).toEqual([{ id: 1, name: 'A' }, { id: 2, name: 'B' }]);
        expect(addToWatchlist(one, { id: 1, name: 'A again' })).toEqual(one);
    });
    it('refuses a show without a real id', () => {
        expect(addToWatchlist([], { id: 0, name: 'x' })).toEqual([]);
        expect(addToWatchlist([], { id: 1.5, name: 'x' })).toEqual([]);
        expect(addToWatchlist([], { id: Number.NaN, name: 'x' })).toEqual([]);
    });
    it('keeps the newest when it is full', () => {
        let list = Array.from({ length: MAX_WATCHLIST }, (_, i) => ({ id: i + 1, name: String(i) }));
        list = addToWatchlist(list, { id: 1000, name: 'new' });
        expect(list).toHaveLength(MAX_WATCHLIST);
        expect(list.at(-1)?.id).toBe(1000);
        expect(list.some((item) => item.id === 1)).toBe(false);
    });
    it('removes a show', () => {
        expect(removeFromWatchlist([{ id: 1, name: 'A' }, { id: 2, name: 'B' }], 1)).toEqual([{ id: 2, name: 'B' }]);
    });
    it('reads a version 1 record and drops what is not a show', () => {
        expect(readWatchlist({ v: 1, shows: [{ id: 1, name: 'A' }, { id: 'x' }, null, { id: 1, name: 'again' }, { id: 3 }] })).toEqual([{ id: 1, name: 'A' }, { id: 3, name: '' }]);
    });
    it('gives an empty list for another version or a broken value, never an error', () => {
        for (const bad of [null, undefined, 'x', 3, [], { v: 2, shows: [{ id: 1 }] }, { v: 1 }, { v: 1, shows: 'x' }]) {
            expect(readWatchlist(bad)).toEqual([]);
        }
    });
});

describe('calendar', () => {
    beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 15, 12)); });
    afterEach(() => { vi.useRealTimers(); });
    const show = (airDate: string | null | undefined, extra: object = {}) => ({ id: 1, name: 'A', next_episode_to_air: { air_date: airDate, season_number: 2, episode_number: 3, name: 'Third' }, ...extra });

    it('takes the next episode when it airs today or within two weeks', () => {
        expect(upcomingEpisode(show('2026-12-15'))).toMatchObject({ showId: 1, seasonNumber: 2, episodeNumber: 3, airDate: '2026-12-15' });
        expect(upcomingEpisode(show('2026-12-28'))).not.toBeNull();
        expect(CALENDAR_DAYS).toBe(14);
    });
    it('leaves out episodes that are past, too far away or without a date or numbers', () => {
        expect(upcomingEpisode(show('2026-12-14'))).toBeNull();
        expect(upcomingEpisode(show('2026-12-29'))).toBeNull();
        expect(upcomingEpisode(show(null))).toBeNull();
        expect(upcomingEpisode({ id: 1, next_episode_to_air: null })).toBeNull();
        expect(upcomingEpisode({ id: 1, next_episode_to_air: { air_date: '2026-12-16' } })).toBeNull();
    });
    it('uses the name on the watchlist when the show has none', () => {
        expect(upcomingEpisode(show('2026-12-16', { name: '' }), 'Saved name')?.showName).toBe('Saved name');
    });
    it('groups by day, earliest first, and by show name within a day', () => {
        const ep = (showName: string, airDate: string) => ({ showId: 1, showName, seasonNumber: 1, episodeNumber: 1, airDate });
        const days = groupByDay([ep('Zed', '2026-12-20'), ep('Bee', '2026-12-16'), ep('Ant', '2026-12-20')]);
        expect(days.map((day) => day.date)).toEqual(['2026-12-16', '2026-12-20']);
        expect(days[1].episodes.map((episode) => episode.showName)).toEqual(['Ant', 'Zed']);
    });
});
