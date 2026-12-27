import { useCallback, useEffect, useState } from 'react';
import { claimHeaderPage, type HeaderPage } from './store';
import { headingScrolledAway } from './visibility';

/**
 * Tells the app header which page this is, and watches the page's own `<h1>`: once it has scrolled out of view the header names the
 * page in place of the search bar (see HeaderSlot). Pass `null` while the page is still loading. Put the returned ref on the `<h1>`.
 */
export function useHeaderPage(page: HeaderPage | null) {
    const [heading, setHeading] = useState<HTMLElement | null>(null);
    // The page's fields as a string, so the effect below only runs when something really changed
    const key = page ? JSON.stringify(page) : '';

    useEffect(() => {
        if (!heading || !key) { return; }
        const claim = claimHeaderPage(JSON.parse(key) as HeaderPage);
        const header = document.querySelector<HTMLElement>('.app-header');
        let observer: IntersectionObserver | undefined;

        // "Out of view" means behind the sticky header too, so the observed area starts below it
        const observe = () => {
            observer?.disconnect();
            observer = new IntersectionObserver((entries) => {
                const latest = entries[entries.length - 1];
                if (latest) { claim.setHeadingGone(headingScrolledAway(latest)); }
            }, { rootMargin: `-${header?.offsetHeight ?? 0}px 0px 0px 0px` });
            observer.observe(heading);
        };
        observe();
        // The header is taller on phones; follow it when the window is resized or turned
        const resize = header ? new ResizeObserver(observe) : undefined;
        if (header) { resize?.observe(header); }

        return () => {
            resize?.disconnect();
            observer?.disconnect();
            claim.release();
        };
    }, [heading, key]);

    return useCallback((element: HTMLElement | null) => setHeading(element), []);
}
