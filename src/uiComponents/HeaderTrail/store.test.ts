import { afterEach, describe, expect, it, vi } from 'vitest';
import { claimHeaderPage, getHeaderPageState, subscribeHeaderPage } from './store';

const flush = () => new Promise<void>((resolve) => queueMicrotask(resolve));

afterEach(async () => {
    await flush();
});

describe('header page store', () => {
    it('holds the page that claimed it, and lets go of it', async () => {
        const claim = claimHeaderPage({ showId: 1, showName: 'A' });
        expect(getHeaderPageState()).toEqual({ page: { showId: 1, showName: 'A' }, headingGone: false });
        claim.setHeadingGone(true);
        expect(getHeaderPageState().headingGone).toBe(true);
        claim.release();
        await flush();
        expect(getHeaderPageState()).toEqual({ page: null, headingGone: false });
    });

    it('lets subscribers know about changes, and stops when they unsubscribe', async () => {
        const listener = vi.fn();
        const unsubscribe = subscribeHeaderPage(listener);
        const claim = claimHeaderPage({ showId: 1 });
        expect(listener).toHaveBeenCalledTimes(1);
        claim.setHeadingGone(true);
        claim.setHeadingGone(true); // no change, no notification
        expect(listener).toHaveBeenCalledTimes(2);
        unsubscribe();
        claim.release();
        await flush();
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('ignores a page that no longer owns the header', async () => {
        const first = claimHeaderPage({ showId: 1 });
        const second = claimHeaderPage({ showId: 2 });
        first.setHeadingGone(true);
        first.release();
        await flush();
        expect(getHeaderPageState()).toEqual({ page: { showId: 2 }, headingGone: false });
        second.release();
        await flush();
        expect(getHeaderPageState().page).toBeNull();
    });

    it('keeps "heading gone" when one episode is replaced by the next, but not for another show', async () => {
        const first = claimHeaderPage({ showId: 1, seasonNumber: 1, episodeNumber: 1 });
        first.setHeadingGone(true);
        first.release();
        const next = claimHeaderPage({ showId: 1, seasonNumber: 1, episodeNumber: 2 });
        expect(getHeaderPageState().headingGone).toBe(true);
        next.release();
        const other = claimHeaderPage({ showId: 2 });
        await flush();
        expect(getHeaderPageState()).toEqual({ page: { showId: 2 }, headingGone: false });
        other.release();
    });
});
