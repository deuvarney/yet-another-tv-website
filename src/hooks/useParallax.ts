import { useEffect, useLayoutEffect, useRef } from 'react';
import { useCalmMotion } from './useCalmMotion';

/** How far (px) the picture has moved after the page scrolled `scrollY` px: scroll distance x `speed`, capped at `max` */
export function parallaxShift(scrollY: number, speed: number, max: number) {
    return Math.min(Math.round(scrollY * speed), max);
}

/** How many px of page scroll one whole drift takes: past this the picture stays at `max` */
export function parallaxRange(speed: number, max: number) {
    return max / speed;
}

/** Can the browser tie an animation to the page's scroll position (Chrome 115+, Safari 26)? Then the compositor can move the picture. */
const supportsScrollTimeline = () => typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline: scroll()');

export type ParallaxDriver = 'scroll' | 'js' | 'still';

/**
 * Parallax: the returned ref's element drifts as the page scrolls (scroll distance x `speed`, capped at `max` px), for CSS to turn into a
 * slower-moving transform. The element says which way it is driven in `data-driver`:
 * - `scroll` (browsers with scroll-driven animations): a CSS animation tied to the page's scroll position (`yatw-parallax`, index.css), so the
 *   compositor moves the picture in step with the page with no script per frame. The hook only sets `--parallax-distance` and `--parallax-range`, once.
 * - `js`: every scroll event writes `--parallax-y` in an animation frame (the element's own CSS turns it into a transform).
 * - `still` (Calm mode, which follows the device's reduce-motion setting): no drift and no animation at all.
 */
export function useParallax<T extends HTMLElement = HTMLDivElement>(speed = 0.25, max = 160) {
    const ref = useRef<T>(null);
    const calm = useCalmMotion();
    const driver: ParallaxDriver = calm ? 'still' : supportsScrollTimeline() ? 'scroll' : 'js';

    // Before the first paint, so the picture never shows once in the wrong state
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) { return; }
        el.dataset.driver = driver;
        if (driver === 'scroll') {
            el.style.setProperty('--parallax-distance', `${max}px`);
            el.style.setProperty('--parallax-range', `${parallaxRange(speed, max)}px`);
        }
        return () => {
            delete el.dataset.driver;
            el.style.removeProperty('--parallax-distance');
            el.style.removeProperty('--parallax-range');
        };
    }, [driver, speed, max]);

    useEffect(() => {
        const el = ref.current;
        if (!el || driver !== 'js') { return; }

        let frame = 0;
        const update = () => {
            frame = 0;
            el.style.setProperty('--parallax-y', `${parallaxShift(window.scrollY, speed, max)}px`);
        };
        const onScroll = () => {
            if (!frame) { frame = requestAnimationFrame(update); }
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) { cancelAnimationFrame(frame); }
            el.style.removeProperty('--parallax-y');
        };
    }, [speed, max, driver]);

    return ref;
}
