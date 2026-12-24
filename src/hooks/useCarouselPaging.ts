import { useCallback, useState } from 'react';
import type { CarouselApi } from '@/components/ui/carousel';
import { useI18n } from '@/i18n';

const EDGE_TOLERANCE = 2; // px

/**
 * Page-by-page scrolling for an Embla carousel whose slides have different widths, without ever skipping one.
 *
 * "Next" brings the first slide that is cut off on the right to the left edge; "Previous" goes back by one viewport
 * width. (Counting the slides that are in view and jumping that many instead skips the partly visible slide at the
 * right edge, and it can't be trusted while the carousel is still animating.)
 *
 * Positions are taken as they will be once the current animation ends, so quick repeated clicks keep paging correctly.
 *
 * Everything is measured from the edge where reading starts (the left in English, the right in Arabic), so "next" means
 * "further along in the reading direction" in both.
 */
export function useCarouselPaging() {
    const [api, setApi] = useState<CarouselApi>();
    const { dir } = useI18n();

    const scrollPage = useCallback((direction: 1 | -1) => {
        if (!api) { return; }
        const engine = api.internalEngine();
        const slides = api.slideNodes();
        const viewport = api.rootNode().getBoundingClientRect();
        const rtl = dir === 'rtl';
        // Where the track is heading, relative to where it is drawn right now (moving forward is a smaller location in both directions)
        const shift = engine.target.get() - engine.location.get();
        // Each slide's start and end, in pixels from the viewport's reading-start edge
        const boxes = slides.map((slide) => {
            const box = slide.getBoundingClientRect();
            return rtl
                ? { start: viewport.right - box.right + shift, end: viewport.right - box.left + shift }
                : { start: box.left - viewport.left + shift, end: box.right - viewport.left + shift };
        });

        let target: number;
        if (direction === 1) {
            target = boxes.findIndex((box) => box.end > viewport.width + EDGE_TOLERANCE);
        } else {
            // A slide aligned to the start sits `startInset` px from the viewport edge (the carousel's negative margin)
            const startInset = boxes[0].start + (engine.scrollSnaps[0] - engine.target.get());
            const firstFull = boxes.findIndex((box) => box.start >= startInset - EDGE_TOLERANCE);
            if (firstFull <= 0) {
                target = 0;
            } else {
                const wanted = boxes[firstFull].start - viewport.width;
                target = Math.max(0, boxes.findIndex((box) => box.start >= wanted - EDGE_TOLERANCE));
            }
        }
        if (target < 0) { return; }

        // The snap that puts that slide at the start. (Not `slideRegistry`/index maths: trimmed snaps at the ends mean snap
        // numbers don't line up with slide numbers.) The nearest snap to the wanted position also clamps correctly at the end.
        const wanted = engine.scrollSnaps[0] - (boxes[target].start - boxes[0].start);
        let snap = 0;
        engine.scrollSnaps.forEach((position, index) => {
            if (Math.abs(position - wanted) < Math.abs(engine.scrollSnaps[snap] - wanted)) { snap = index; }
        });
        api.scrollTo(snap);
    }, [api, dir]);

    const onKeyDownCapture = useCallback((event: React.KeyboardEvent) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') { return; }
        // Replaces the carousel's own arrow-key handling
        event.preventDefault();
        event.stopPropagation();
        // Reading right to left, "forward" is the left arrow
        const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
        scrollPage(event.key === forward ? 1 : -1);
    }, [scrollPage, dir]);

    return {
        setApi,
        onPrevious: () => scrollPage(-1),
        onNext: () => scrollPage(1),
        onKeyDownCapture,
    };
}
