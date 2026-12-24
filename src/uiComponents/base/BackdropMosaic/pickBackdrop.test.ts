import { describe, expect, it } from 'vitest';
import { parallaxOffset, pickBackdrop, tileCountFor, wrapCount } from './pickBackdrop';

describe('pickBackdrop', () => {
    const pool = ['/a.jpg', '/b.jpg', '/c.jpg'];

    it('never picks a picture that is already on screen while there is one that is not', () => {
        for (const random of [0, 0.34, 0.67, 0.999]) {
            expect(pickBackdrop(pool, new Set(['/a.jpg', '/c.jpg']), '/a.jpg', new Set(), () => random)).toBe('/b.jpg');
        }
    });

    it('spreads its choice over the free pictures', () => {
        expect(pickBackdrop(pool, new Set(), '', new Set(), () => 0)).toBe('/a.jpg');
        expect(pickBackdrop(pool, new Set(), '', new Set(), () => 0.5)).toBe('/b.jpg');
        expect(pickBackdrop(pool, new Set(), '', new Set(), () => 0.999)).toBe('/c.jpg');
    });

    it('with a small pool, reuses a picture but never the tile\'s own', () => {
        for (const random of [0, 0.5, 0.999]) {
            expect(pickBackdrop(pool, new Set(pool), '/b.jpg', new Set(), () => random)).not.toBe('/b.jpg');
        }
    });

    it('brings in pictures nobody has shown yet before repeating any', () => {
        const seen = new Set(['/a.jpg', '/b.jpg']);
        for (const random of [0, 0.5, 0.999]) {
            expect(pickBackdrop(pool, new Set(), '', seen, () => random)).toBe('/c.jpg');
        }
        // Everything has been shown: back to picking any that is not on screen
        expect(pickBackdrop(pool, new Set(['/a.jpg']), '', new Set(pool), () => 0)).toBe('/b.jpg');
    });

    it('returns null when there is nothing different to show', () => {
        expect(pickBackdrop(['/a.jpg'], new Set(['/a.jpg']), '/a.jpg')).toBeNull();
        expect(pickBackdrop([], new Set())).toBeNull();
    });
});

describe('tileCountFor', () => {
    it('is two bands of three tiles on a wide screen and two single tiles on a phone', () => {
        expect(tileCountFor(true)).toBe(6);
        expect(tileCountFor(false)).toBe(2);
    });
});

describe('parallaxOffset', () => {
    it('moves up slower than the page', () => {
        expect(parallaxOffset(1000, 5000, 0.3)).toBe(-300);
        expect(parallaxOffset(0, 5000, 0.3)).toBe(-0);
    });

    it('starts over after one period, and ignores overscroll', () => {
        expect(parallaxOffset(5000 / 0.3, 5000, 0.3)).toBeCloseTo(-0, 5);
        expect(parallaxOffset(-80, 5000, 0.3)).toBe(-0);
    });

    it('stays put until the period is known', () => {
        expect(parallaxOffset(900, 0, 0.3)).toBe(0);
    });
});

describe('wrapCount', () => {
    it('counts the times the pattern has gone round', () => {
        expect(wrapCount(0, 1000, 0.3)).toBe(0);
        expect(wrapCount(3333, 1000, 0.3)).toBe(0);
        expect(wrapCount(3334, 1000, 0.3)).toBe(1);
        expect(wrapCount(10000, 1000, 0.3)).toBe(3);
        expect(wrapCount(500, 0, 0.3)).toBe(0);
        expect(wrapCount(-50, 1000, 0.3)).toBe(0);
    });
});
