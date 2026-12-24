export interface Box { left: number; top: number; width: number; height: number }

/** How many columns the opened panel covers */
export const PEEK_COLUMNS = 3;

/**
 * Where the opened panel goes. It covers PEEK_COLUMNS cards of the card's row, starting at the hovered card, or further left when
 * the card is too near the right edge (so it never leaves the grid), and always includes the hovered card.
 * `column` is the card's column (0-based), `columns` how many the grid has, `gap` the space between cards.
 * Returns null when the grid is too narrow to cover that many cards.
 */
export function peekBox(card: Box, column: number, columns: number, gap: number): Box | null {
    if (columns < PEEK_COLUMNS) { return null; }
    const first = Math.min(column, columns - PEEK_COLUMNS);
    return {
        left: card.left - (column - first) * (card.width + gap),
        top: card.top,
        width: PEEK_COLUMNS * card.width + (PEEK_COLUMNS - 1) * gap,
        height: card.height,
    };
}

/** The `clip-path: inset()` values (px: top right bottom left) that cut the panel down to the card, to grow from */
export function insetToCard(panel: Box, card: Box): [number, number, number, number] {
    return [
        card.top - panel.top,
        panel.left + panel.width - (card.left + card.width),
        panel.top + panel.height - (card.top + card.height),
        card.left - panel.left,
    ];
}
