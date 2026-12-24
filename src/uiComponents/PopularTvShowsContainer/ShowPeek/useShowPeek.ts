import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Show } from '@/types/themoviedbTypes';
import { peekBox, type Box } from './geometry';

/** How long the pointer rests on a card before it opens */
const DWELL_MS = 1500;
export interface Peek { show: Show; panel: Box; card: Box }

/**
 * After the pointer has rested on a poster for a moment, the poster opens into a wider panel over its neighbours: the show's backdrop
 * picture with a little more about it. For a mouse or pen only (touch has no hover), and only an extra: everything in it is on the
 * show's page, which the poster still links to, so the panel is hidden from assistive technology.
 */
export function useShowPeek(shows: readonly Show[], columns: number) {
    const [peek, setPeek] = useState<Peek | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const target = useRef<number | null>(null);

    const cancel = useCallback(() => { clearTimeout(timer.current); target.current = null; }, []);
    const close = useCallback(() => { cancel(); setPeek(null); }, [cancel]);
    useEffect(() => cancel, [cancel]);

    // Escape closes it
    useEffect(() => {
        if (!peek) { return; }
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { close(); } };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [peek, close]);

    const onPointerOver = useCallback((event: ReactPointerEvent<HTMLElement>) => {
        if (event.pointerType === 'touch') { return; }
        const element = event.target as Element;
        if (element.closest('.show-peek')) { return; } // still on the open panel
        const link = element.closest<HTMLElement>('[data-show-id]');
        if (!link) { cancel(); setPeek(null); return; }
        const id = Number(link.dataset.showId);
        if (id === target.current) { return; }
        cancel();
        setPeek(null);
        target.current = id;
        timer.current = setTimeout(() => {
            const grid = link.offsetParent as HTMLElement | null;
            const index = shows.findIndex((show) => show.id === id);
            if (!grid || index < 0 || !columns) { return; }
            const card: Box = { left: link.offsetLeft, top: link.offsetTop, width: link.offsetWidth, height: link.offsetHeight };
            const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
            const panel = peekBox(card, index % columns, columns, gap);
            if (panel) { setPeek({ show: shows[index], panel, card }); }
        }, DWELL_MS);
    }, [cancel, shows, columns]);

    return { peek, close, gridProps: { onPointerOver, onPointerLeave: close } };
}

