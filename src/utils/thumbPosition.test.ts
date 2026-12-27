import { describe, expect, it } from 'vitest';
import { thumbStart } from './thumbPosition';

describe('thumbStart', () => {
    // A 200px track with a narrow icon-only button (4..48) and a wide one with its label (48..196)
    it('is the button\'s left edge when the page reads left to right', () => {
        expect(thumbStart(4, 44, 200, false)).toBe(4);
        expect(thumbStart(48, 148, 200, false)).toBe(48);
    });

    it('is measured from the right edge when the page reads right to left', () => {
        expect(thumbStart(4, 44, 200, true)).toBe(152);
        expect(thumbStart(48, 148, 200, true)).toBe(4);
    });

    it('keeps the thumb inside the track for the first and last button, whatever the widths', () => {
        for (const rtl of [false, true]) {
            for (const [left, width] of [[4, 44], [48, 148], [4, 148], [152, 44]]) {
                const start = thumbStart(left, width, 200, rtl);
                expect(start).toBeGreaterThanOrEqual(0);
                expect(start + width).toBeLessThanOrEqual(200);
            }
        }
    });
});
