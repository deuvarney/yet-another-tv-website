import { describe, expect, it } from 'vitest';
import { headingScrolledAway } from './visibility';

const entry = (isIntersecting: boolean, bottom: number, rootTop: number | null) => ({
    isIntersecting,
    boundingClientRect: { bottom },
    rootBounds: rootTop === null ? null : { top: rootTop },
});

describe('headingScrolledAway', () => {
    it('is false while any of the heading is in view', () => {
        expect(headingScrolledAway(entry(true, 120, 62))).toBe(false);
    });

    it('is true once the heading has gone up behind the header', () => {
        expect(headingScrolledAway(entry(false, 40, 62))).toBe(true);
        expect(headingScrolledAway(entry(false, 62, 62))).toBe(true);
    });

    it('is false for a heading that is still below the screen', () => {
        expect(headingScrolledAway(entry(false, 1400, 62))).toBe(false);
    });

    it('measures from the top of the window when the observer reports no root area', () => {
        expect(headingScrolledAway(entry(false, -10, null))).toBe(true);
        expect(headingScrolledAway(entry(false, 500, null))).toBe(false);
    });
});
