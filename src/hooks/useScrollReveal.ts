import { useEffect, useState } from 'react';

/**
 * "Headroom" behaviour for a sticky bar: hidden while scrolling down, shown again as soon as you scroll back up a little
 * (`revealDistance` px), and always shown near the top of the page.
 *
 * Returns whether the bar should be shown, and whether the page has scrolled away from the top at all.
 */
export function useScrollReveal(topOffset = 120, hideDistance = 12, revealDistance = 40) {
    const [state, setState] = useState({ revealed: true, scrolled: false });

    useEffect(() => {
        let last = window.scrollY;
        let turnPoint = last; // where the scroll direction last changed
        let direction: 1 | -1 = 1;
        let frame = 0;

        const update = () => {
            frame = 0;
            const y = window.scrollY;
            if (y === last) { return; }
            const nextDirection = y > last ? 1 : -1;
            if (nextDirection !== direction) {
                direction = nextDirection;
                turnPoint = last;
            }
            last = y;

            let revealed: boolean | undefined;
            if (y <= topOffset) {
                revealed = true;
            } else if (direction === 1 && y - turnPoint > hideDistance) {
                revealed = false;
            } else if (direction === -1 && turnPoint - y > revealDistance) {
                revealed = true;
            }
            setState((previous) => {
                const next = { revealed: revealed ?? previous.revealed, scrolled: y > 8 };
                return next.revealed === previous.revealed && next.scrolled === previous.scrolled ? previous : next;
            });
        };
        const onScroll = () => {
            if (!frame) { frame = requestAnimationFrame(update); }
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        update();
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) { cancelAnimationFrame(frame); }
        };
    }, [topOffset, hideDistance, revealDistance]);

    return state;
}

/**
 * A bar that sticks just under the app header (whatever its height is: it is taller on phones, where the search drops to its own row),
 * hides while scrolling down and returns after scrolling up a little. Spread the returned `props` on the bar's element
 * and style it with `.sticky-toolbar` (see index.css).
 *
 * With `tuckHeader`, the bar also asks the app header to tuck its search row away on a phone while the bar is hidden, so the two
 * go and come together (the CSS is in AppContainer/styles.scss; it reads the `data-tucks-header` attribute, so nothing runs per scroll).
 */
export function useStickyToolbar(options: { tuckHeader?: boolean } = {}) {
    const { revealed, scrolled } = useScrollReveal();
    // A state-backed ref: the bar may render later than the component that owns the hook (e.g. once search results arrive)
    const [toolbar, ref] = useState<HTMLDivElement | null>(null);
    useEffect(() => {
        const header = document.querySelector<HTMLElement>('.app-header');
        if (!header || !toolbar) { return; }
        const setOffset = () => toolbar.style.setProperty('--toolbar-top', `${header.offsetHeight}px`);
        setOffset();
        const observer = new ResizeObserver(setOffset);
        observer.observe(header);
        return () => observer.disconnect();
    }, [toolbar]);

    return {
        ref,
        'data-hidden': revealed ? undefined : 'true',
        'data-scrolled': scrolled ? 'true' : undefined,
        'data-tucks-header': options.tuckHeader ? 'true' : undefined,
    } as const;
}
