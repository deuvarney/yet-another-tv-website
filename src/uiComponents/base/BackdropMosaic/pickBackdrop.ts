/**
 * Chooses the next picture for one tile of the mosaic, at random. Pictures nobody has shown yet come first, so as more shows load
 * (the list keeps loading while you scroll) the mosaic keeps bringing in new ones before it repeats any. After those: a picture no
 * tile is showing right now; and, when the pool is small and every picture is on screen, any picture other than this tile's own.
 * `taken` holds what the tiles show now, `seen` everything shown so far. Returns null when there is nothing different to show.
 */
export function pickBackdrop(pool: readonly string[], taken: ReadonlySet<string>, own = '', seen: ReadonlySet<string> = new Set(), random: () => number = Math.random): string | null {
    const free = pool.filter((path) => !taken.has(path));
    const fresh = free.filter((path) => !seen.has(path));
    const choices = fresh.length ? fresh : free.length ? free : pool.filter((path) => path !== own);
    if (!choices.length) { return null; }
    return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
}

/** Tiles in one repeat of the pattern: two bands of three on a wide screen, two single-picture bands on a phone */
export function tileCountFor(wide: boolean): number {
    return wide ? 6 : 2;
}

/**
 * Where the pattern is when the page has scrolled `scrollY` px: it moves up slower than the page (`speed` of the distance) and
 * starts over after one `period` (the pattern is drawn twice, one after the other, so the start over cannot be seen).
 */
export function parallaxOffset(scrollY: number, period: number, speed: number): number {
    if (period <= 0) { return 0; }
    return -((Math.max(0, scrollY) * speed) % period);
}

/**
 * How many times the pattern has gone round (each time, the repeat that has just scrolled out of the window can be given new pictures).
 */
export function wrapCount(scrollY: number, period: number, speed: number): number {
    if (period <= 0) { return 0; }
    return Math.floor(Math.max(0, scrollY) * speed / period);
}

/**
 * The stretch of page scroll (px from the top of the page) over which the pattern's `wrap`-th trip goes from the top of its path to the
 * end of it, for a scroll-driven animation (`animation-range`): the pattern travels one `period` while the page scrolls `period / speed`,
 * which is `parallaxOffset` without the start over. Once the page has gone past `end` the next trip (`wrap + 1`) takes over.
 */
export function driftRange(wrap: number, period: number, speed: number): { start: number; end: number } {
    if (period <= 0 || speed <= 0) { return { start: 0, end: 0 }; }
    const trip = period / speed;
    return { start: Math.max(0, wrap) * trip, end: (Math.max(0, wrap) + 1) * trip };
}
