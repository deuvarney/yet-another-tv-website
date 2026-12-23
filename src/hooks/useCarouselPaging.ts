import { useCallback, useState } from 'react';
import type { CarouselApi } from '@/components/ui/carousel';

const EDGE_TOLERANCE = 2; // px

/**
 * Page-by-page scrolling for an Embla carousel whose slides have different widths, without ever skipping one.
 *
 * "Next" brings the first slide that is cut off on the right to the left edge; "Previous" goes back by one viewport
 * width. (Counting the slides that are in view and jumping that many instead skips the partly visible slide at the
 * right edge, and it can't be trusted while the carousel is still animating.)
 *
 * Positions are taken as they will be once the current animation ends, so quick repeated clicks keep paging correctly.
 */
export function useCarouselPaging() {
    const [api, setApi] = useState<CarouselApi>();

    const scrollPage = useCallback((direction: 1 | -1) => {
        if (!api) { return; }
        const engine = api.internalEngine();
        const slides = api.slideNodes();
        const viewport = api.rootNode().getBoundingClientRect();
        // Where the track is heading, relative to where it is drawn right now
        const shift = engine.target.get() - engine.location.get();
        const boxes = slides.map((slide) => {
            const box = slide.getBoundingClientRect();
            return { left: box.left + shift, right: box.right + shift };
        });

        let target: number;
        if (direction === 1) {
            target = boxes.findIndex((box) => box.right > viewport.right + EDGE_TOLERANCE);
        } else {
            // A slide aligned to the start sits `startInset` px from the viewport edge (the carousel's negative margin)
            const startInset = boxes[0].left + (engine.scrollSnaps[0] - engine.target.get()) - viewport.left;
            const firstFull = boxes.findIndex((box) => box.left >= viewport.left + startInset - EDGE_TOLERANCE);
            if (firstFull <= 0) {
                target = 0;
            } else {
                const wanted = boxes[firstFull].left - viewport.width;
                target = Math.max(0, boxes.findIndex((box) => box.left >= wanted - EDGE_TOLERANCE));
            }
        }
        if (target < 0) { return; }

        // The snap that puts that slide at the start. (Not `slideRegistry`/index maths: trimmed snaps at the ends mean snap
        // numbers don't line up with slide numbers.) The nearest snap to the wanted position also clamps correctly at the end.
        const wanted = engine.scrollSnaps[0] - (boxes[target].left - boxes[0].left);
        let snap = 0;
        engine.scrollSnaps.forEach((position, index) => {
            if (Math.abs(position - wanted) < Math.abs(engine.scrollSnaps[snap] - wanted)) { snap = index; }
        });
        api.scrollTo(snap);
    }, [api]);

    const onKeyDownCapture = useCallback((event: React.KeyboardEvent) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') { return; }
        // Replaces the carousel's own arrow-key handling
        event.preventDefault();
        event.stopPropagation();
        scrollPage(event.key === 'ArrowRight' ? 1 : -1);
    }, [scrollPage]);

    return {
        setApi,
        onPrevious: () => scrollPage(-1),
        onNext: () => scrollPage(1),
        onKeyDownCapture,
    };
}
