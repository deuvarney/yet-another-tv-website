import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useCalmMotion } from '@/hooks/useCalmMotion';
import { parallaxOffset, pickBackdrop, tileCountFor } from './pickBackdrop';
import './styles.scss';

/** A medium size is plenty: each tile is a fraction of the screen, and the picture sits dimmed behind the cards */
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w780';
/** Each tile changes picture this often, plus a different extra amount per tile so they never change together */
const CHANGE_EVERY_MS = 7000;
const STAGGER_MS = 1300;
/** The first picture of each tile arrives one after another, like the posters do */
const FIRST_PICTURE_STAGGER_MS = 220;
/** The pictures drift up at this share of the page's scroll speed */
const PARALLAX_SPEED = 0.3;

const WIDE_QUERY = '(min-width: 700px)';
function subscribeWide(onChange: () => void) {
    const query = window.matchMedia(WIDE_QUERY);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}
const isWide = () => window.matchMedia(WIDE_QUERY).matches;

/** Someone who asked their browser to save data gets no decorative pictures at all */
const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

interface Shown { current: string; previous: string }
const EMPTY: Shown = { current: '', previous: '' };

/**
 * One picture, drawn on a canvas (cover-fitted, like a background image). A canvas, not a CSS background, on purpose: browsers
 * count large background images as "the main content" when timing how fast a page loaded, and these are decoration that arrives
 * after the real content.
 */
function Picture({ path, fade }: { path: string; fade: boolean }) {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const element = canvas.current;
        if (!element) { return; }
        const image = new Image();
        let loaded = false;
        const draw = () => {
            if (!loaded) { return; }
            const scale = Math.min(window.devicePixelRatio || 1, 2);
            const width = Math.max(1, Math.round(element.clientWidth * scale));
            const height = Math.max(1, Math.round(element.clientHeight * scale));
            element.width = width;
            element.height = height;
            // "cover": fill the tile, crop what does not fit, keep the picture's shape
            const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight);
            const drawnWidth = image.naturalWidth * ratio;
            const drawnHeight = image.naturalHeight * ratio;
            element.getContext('2d')?.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
        };
        image.onload = () => { loaded = true; draw(); };
        image.src = `${IMAGE_BASE}${path}`;
        const observer = new ResizeObserver(draw);
        observer.observe(element);
        return () => { observer.disconnect(); image.onload = null; };
    }, [path]);

    return <canvas ref={canvas} data-path={path} className={fade ? 'BackdropMosaic-image yatw-img-fade' : 'BackdropMosaic-image'} style={fade ? { animationDuration: '1.8s' } : undefined} />;
}

function Tile({ index, shown }: { index: number; shown: Shown }) {
    return (
        <div className={`BackdropMosaic-tile BackdropMosaic-tile-${index}`}>
            {!!shown.previous && <Picture key={`previous-${shown.previous}`} path={shown.previous} fade={false} />}
            {!!shown.current && <Picture key={shown.current} path={shown.current} fade />}
        </div>
    );
}

/** The pictures the tiles show, and the timers that change them one at a time */
function useRotatingPictures(count: number, pictures: readonly string[], still: boolean): Shown[] {
    const [shown, setShown] = useState<Shown[]>(() => Array.from({ length: count }, () => EMPTY));
    const pool = useRef(pictures);
    useEffect(() => { pool.current = pictures; }, [pictures]);

    useEffect(() => {
        let stopped = false;
        const timers = new Set<ReturnType<typeof setTimeout>>();
        const taken = new Set<string>();
        const own: string[] = Array.from({ length: count }, () => '');

        const change = (index: number) => {
            if (stopped) { return; }
            const next = document.hidden ? null : pickBackdrop(pool.current, taken, own[index]);
            if (next) {
                // Reserve it now so another tile does not pick it while it downloads
                taken.add(next);
                const image = new Image();
                image.onload = () => {
                    if (stopped) { return; }
                    taken.delete(own[index]);
                    own[index] = next;
                    setShown((all) => all.map((tile, at) => at === index ? { current: next, previous: tile.current } : tile));
                };
                image.onerror = () => taken.delete(next);
                image.src = `${IMAGE_BASE}${next}`;
            }
            if (!still) { timers.add(setTimeout(() => change(index), CHANGE_EVERY_MS + index * STAGGER_MS)); }
        };

        for (let index = 0; index < count; index++) { timers.add(setTimeout(() => change(index), index * FIRST_PICTURE_STAGGER_MS)); }
        return () => { stopped = true; timers.forEach(clearTimeout); };
    }, [count, still]);

    return shown;
}

/** Moves the pictures up slower than the page scrolls (see parallaxOffset). Does nothing in Calm mode. */
function useMosaicParallax(layer: React.RefObject<HTMLDivElement | null>, still: boolean) {
    useEffect(() => {
        const element = layer.current;
        const first = element?.firstElementChild as HTMLElement | null;
        if (!element || !first || still) { return; }
        let period = first.offsetHeight;
        let frame = 0;
        const update = () => {
            frame = 0;
            element.style.setProperty('--mosaic-y', `${Math.round(parallaxOffset(window.scrollY, period, PARALLAX_SPEED))}px`);
        };
        const onScroll = () => { if (!frame) { frame = requestAnimationFrame(update); } };
        const observer = new ResizeObserver(() => { period = first.offsetHeight; update(); });
        observer.observe(first);
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            observer.disconnect();
            if (frame) { cancelAnimationFrame(frame); }
            element.style.removeProperty('--mosaic-y');
        };
    }, [layer, still]);
}

interface BackdropMosaicProps {
    /** TMDB backdrop paths (the `backdrop_path` of the shows on the page): the pictures the tiles take turns showing */
    backdropPaths: readonly (string | null | undefined)[];
}

/**
 * Behind the list of shows: the shows' own backdrop pictures in tiles of different sizes. A band with two small pictures beside
 * a large one is followed by a band with the large one on the other side; on a phone each band is one picture. Each tile fades to
 * another picture every few seconds, and as the page scrolls the pictures drift past more slowly than the cards (parallax).
 * Decorative only (hidden from assistive technology). In Calm mode the pictures stay put.
 */
export default function BackdropMosaic({ backdropPaths }: BackdropMosaicProps) {
    const wide = useSyncExternalStore(subscribeWide, isWide, () => true);
    const pictures = useMemo(() => [...new Set(backdropPaths.filter((path): path is string => !!path))], [backdropPaths]);
    if (savesData() || !pictures.length) { return null; }
    // Keyed by the tile count: turning a tablet around starts the other pattern from scratch
    return <Mosaic key={tileCountFor(wide)} count={tileCountFor(wide)} pictures={pictures} />;
}

function Mosaic({ count, pictures }: { count: number; pictures: readonly string[] }) {
    const calm = useCalmMotion();
    const layer = useRef<HTMLDivElement>(null);
    const shown = useRotatingPictures(count, pictures, calm);
    useMosaicParallax(layer, calm);

    // Drawn twice, one repeat after the other, so the parallax can start over without a visible jump
    return (
        <div className="BackdropMosaic" aria-hidden="true" data-testid="backdrop-mosaic">
            <div className="BackdropMosaic-layer" ref={layer}>
                {[0, 1].map((repeat) => (
                    <div className="BackdropMosaic-repeat" key={repeat}>
                        {shown.map((tile, index) => <Tile key={index} index={index} shown={tile} />)}
                    </div>
                ))}
            </div>
        </div>
    );
}
