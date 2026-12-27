/** The parts of an IntersectionObserverEntry that decide it */
export interface HeadingEntry {
    isIntersecting: boolean;
    boundingClientRect: { bottom: number };
    rootBounds: { top: number } | null;
}

/**
 * Has the heading scrolled away through the top (under the sticky header)? Being below the fold does not count: the header would
 * name a page whose heading you have not reached yet.
 */
export function headingScrolledAway(entry: HeadingEntry): boolean {
    if (entry.isIntersecting) { return false; }
    const top = entry.rootBounds?.top ?? 0;
    return entry.boundingClientRect.bottom <= top;
}
