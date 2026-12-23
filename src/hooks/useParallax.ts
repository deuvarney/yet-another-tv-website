import { useEffect, useRef } from 'react';

/**
 * Parallax: sets a `--parallax-y` CSS variable on the returned ref's element as the page scrolls (scroll distance x `speed`,
 * capped at `max` px), for CSS to turn into a slower-moving transform. Does nothing when the user prefers reduced motion.
 */
export function useParallax<T extends HTMLElement = HTMLDivElement>(speed = 0.25, max = 160) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }

        let frame = 0;
        const update = () => {
            frame = 0;
            el.style.setProperty('--parallax-y', `${Math.min(Math.round(window.scrollY * speed), max)}px`);
        };
        const onScroll = () => {
            if (!frame) { frame = requestAnimationFrame(update); }
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) { cancelAnimationFrame(frame); }
        };
    }, [speed, max]);

    return ref;
}
