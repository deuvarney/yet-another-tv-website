import { describe, expect, it } from 'vitest';
import { insetToCard, peekBox } from './geometry';

const card = (column: number) => ({ left: 24 + column * 240, top: 100, width: 200, height: 300 });

describe('peekBox', () => {
    it('opens to the right from the hovered card', () => {
        expect(peekBox(card(1), 1, 6, 40)).toEqual({ left: 264, top: 100, width: 680, height: 300 });
    });

    it('shifts left near the right edge, so it stays inside the grid and still covers the card', () => {
        const box = peekBox(card(5), 5, 6, 40)!;
        expect(box.left + box.width).toBe(24 + 5 * 240 + 200); // ends where the last column ends
        expect(box.left).toBeLessThanOrEqual(card(5).left);
        expect(box.left + box.width).toBeGreaterThanOrEqual(card(5).left + card(5).width);
        expect(peekBox(card(4), 4, 6, 40)!.left).toBe(card(3).left);
    });

    it('does not open on a grid narrower than the panel', () => {
        expect(peekBox(card(0), 0, 2, 40)).toBeNull();
    });
});

describe('insetToCard', () => {
    it('cuts the panel down to the card', () => {
        const panel = peekBox(card(5), 5, 6, 40)!;
        const [top, right, bottom, left] = insetToCard(panel, card(5));
        expect([top, bottom]).toEqual([0, 0]);
        expect(right).toBe(0);
        expect(left).toBe(2 * 240);
    });
});
