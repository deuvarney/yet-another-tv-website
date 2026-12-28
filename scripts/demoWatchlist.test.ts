import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain .mjs script, shared with scripts/buildDemoData.mjs
import { MAX_UPCOMING, MIN_SHOWS, pickDemoWatchlist, UPCOMING_DAYS } from './demoWatchlist.mjs';

const show = (id: number, next?: string) => ({ id, name: `Show ${id}`, next });
const TODAY = '2026-12-15';

describe('pickDemoWatchlist', () => {
    it('takes the shows with an episode coming up, soonest first', () => {
        const picked = pickDemoWatchlist([show(1, '2026-12-25'), show(2, '2026-12-16'), show(3, '2026-12-20'), show(4), show(5), show(6)], TODAY);
        expect(picked.map((item: { id: number }) => item.id).slice(0, 3)).toEqual([2, 3, 1]);
    });

    it('keeps only id and name', () => {
        expect(pickDemoWatchlist([show(1, '2026-12-16')], TODAY)[0]).toEqual({ id: 1, name: 'Show 1' });
    });

    it('leaves out episodes that already aired or are too far off', () => {
        const candidates = [show(1, '2026-12-14'), show(2, '2026-12-15'), show(3, '2027-01-04'), show(4, '2027-01-05'), show(5, 'not a date')];
        const picked = pickDemoWatchlist(candidates, TODAY).map((item: { id: number }) => item.id);
        // Today and the last day of the window count; yesterday, the day after the window and nonsense do not (they may still fill the list)
        expect(picked.slice(0, 2)).toEqual([2, 3]);
        expect(UPCOMING_DAYS).toBe(21);
    });

    it('is capped, and the cap is not filled with the same show twice', () => {
        const many = Array.from({ length: 20 }, (_, index) => show(index + 1, '2026-12-20'));
        const picked = pickDemoWatchlist(many, TODAY);
        expect(picked).toHaveLength(MAX_UPCOMING);
        expect(new Set(picked.map((item: { id: number }) => item.id)).size).toBe(MAX_UPCOMING);
    });

    it('adds the most popular shows when a quiet week leaves too few', () => {
        const candidates = [show(1), show(2, '2026-12-18'), show(3), show(4), show(5), show(6)];
        const picked = pickDemoWatchlist(candidates, TODAY).map((item: { id: number }) => item.id);
        expect(picked).toEqual([2, 1, 3, 4]);
        expect(picked).toHaveLength(MIN_SHOWS);
    });

    it('does not add filler when enough have an episode coming up', () => {
        const candidates = [show(1, '2026-12-16'), show(2, '2026-12-17'), show(3, '2026-12-18'), show(4, '2026-12-19'), show(5)];
        expect(pickDemoWatchlist(candidates, TODAY).map((item: { id: number }) => item.id)).toEqual([1, 2, 3, 4]);
    });

    it('works with no shows at all', () => {
        expect(pickDemoWatchlist([], TODAY)).toEqual([]);
    });
});
