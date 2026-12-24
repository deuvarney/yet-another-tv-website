/**
 * Chooses the next picture for one tile of the mosaic, at random: one that no tile is showing right now, or, when the pool is
 * small and every picture is on screen already, any picture other than this tile's own current one.
 * `taken` holds what every tile shows. Returns null when there is nothing different to show.
 */
export function pickBackdrop(pool: readonly string[], taken: ReadonlySet<string>, own = '', random: () => number = Math.random): string | null {
    const free = pool.filter((path) => !taken.has(path));
    const choices = free.length ? free : pool.filter((path) => path !== own);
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
