import { describe, expect, it } from 'vitest';
import { parallaxRange, parallaxShift } from './useParallax';

describe('parallax', () => {
    it('moves at a share of the scroll, in whole pixels', () => {
        expect(parallaxShift(0, 0.25, 160)).toBe(0);
        expect(parallaxShift(100, 0.25, 160)).toBe(25);
        expect(parallaxShift(101, 0.12, 90)).toBe(12);
    });

    it('stops at the cap', () => {
        expect(parallaxShift(640, 0.25, 160)).toBe(160);
        expect(parallaxShift(100000, 0.25, 160)).toBe(160);
    });

    it('the scroll range of the animation is where the cap is reached', () => {
        expect(parallaxRange(0.25, 160)).toBe(640);
        expect(parallaxRange(0.3, 120)).toBeCloseTo(400);
        expect(parallaxShift(parallaxRange(0.12, 90), 0.12, 90)).toBe(90);
    });
});
