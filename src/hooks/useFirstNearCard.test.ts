import { describe, expect, it } from 'vitest';
import { revealedUpTo } from './useFirstNearCard';

const ids = [1, 2, 3, 4, 5, 6];

describe('revealedUpTo', () => {
    it('counts the ready cards from the start, up to the first one that is not', () => {
        expect(revealedUpTo(ids, new Set([1, 2, 4]), 0)).toBe(2);
        expect(revealedUpTo(ids, new Set(), 0)).toBe(0);
        expect(revealedUpTo(ids, new Set(ids), 0)).toBe(6);
    });

    it('does not wait for the cards before the start (far above the window, never requested)', () => {
        // Cards 1 to 3 are far above and never settle; the window starts at card 4
        expect(revealedUpTo(ids, new Set([4, 5]), 3)).toBe(5);
        expect(revealedUpTo(ids, new Set([4, 5]), 0)).toBe(0);
    });

    it('still holds back a card whose predecessor in the window is not ready', () => {
        expect(revealedUpTo(ids, new Set([5, 6]), 3)).toBe(3);
    });

    it('copes with a start outside the list', () => {
        expect(revealedUpTo(ids, new Set(ids), 10)).toBe(6);
        expect(revealedUpTo(ids, new Set(ids), -2)).toBe(6);
        expect(revealedUpTo([], new Set(), 0)).toBe(0);
    });
});
