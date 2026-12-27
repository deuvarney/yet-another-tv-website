import { useCallback, useEffect, useRef, useState } from 'react';

/** Same distance the posters use to start loading (`ImageLoader`): a card this close to the window has its picture requested */
const NEAR_MARGIN = '400px 0px';

/**
 * How far the cards at the start of a list count as settled when the reveal order is worked out: the index to start counting from.
 * `settled` holds the ids of the cards that are ready; from `start` on, the answer is the first card that is not (or the list's length).
 */
export function revealedUpTo(ids: readonly number[], settled: ReadonlySet<number>, start: number) {
    let end = Math.max(0, Math.min(start, ids.length));
    while (end < ids.length && settled.has(ids[end])) { end++; }
    return end;
}

/**
 * Finds the first card of a list that is near the window (the one nearest the top of the list), so that "reveal in order" can
 * start there. Cards far above the window are never requested (see `ImageLoader`), so they never settle on their own: waiting
 * for them held every visible poster back until a timeout (about 4 s) after scrolling far down and coming back.
 *
 * Give each card's element `observe` as its ref (elements need a `data-show-id`); `ids` is the list in order.
 * Returns the index of the first near card, or 0 when none is known yet (the order then starts at the top, as it always did).
 */
export function useFirstNearCard(ids: readonly number[]) {
    const [firstNearId, setFirstNearId] = useState<number | null>(null);
    const nearIds = useRef(new Set<number>());
    const idsRef = useRef(ids);
    useEffect(() => { idsRef.current = ids; }, [ids]); // read later, from the observer's callback
    const observerRef = useRef<IntersectionObserver | null>(null);

    const update = useCallback(() => {
        const list = idsRef.current;
        let first: number | null = null;
        let firstIndex = Infinity;
        for (const id of nearIds.current) {
            const index = list.indexOf(id);
            if (index !== -1 && index < firstIndex) { first = id; firstIndex = index; }
        }
        setFirstNearId(first);
    }, []);

    const observe = useCallback((element: HTMLElement | null) => {
        if (!element || typeof IntersectionObserver === 'undefined') { return; }
        const id = Number(element.dataset.showId);
        observerRef.current ??= new IntersectionObserver((entries) => {
            for (const entry of entries) {
                const entryId = Number((entry.target as HTMLElement).dataset.showId);
                if (entry.isIntersecting) { nearIds.current.add(entryId); } else { nearIds.current.delete(entryId); }
            }
            update();
        }, { rootMargin: NEAR_MARGIN });
        const observer = observerRef.current;
        observer.observe(element);
        return () => {
            observer.unobserve(element);
            if (nearIds.current.delete(id)) { update(); }
        };
    }, [update]);

    const index = firstNearId === null ? -1 : ids.indexOf(firstNearId);
    return { firstNear: Math.max(0, index), observe };
}
