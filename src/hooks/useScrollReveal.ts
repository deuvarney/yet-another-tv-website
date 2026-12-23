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
