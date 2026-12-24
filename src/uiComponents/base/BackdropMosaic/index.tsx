import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useCalmMotion } from '@/hooks/useCalmMotion';
import { parallaxOffset, pickBackdrop, tileCountFor, wrapCount } from './pickBackdrop';
import './styles.scss';

/** A medium size is plenty: each tile is a fraction of the screen, and the picture sits dimmed behind the cards */
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w780';
/** Where the pictures come from (a prop of BackdropMosaic so Storybook can use pictures that need no network) */
const ImageBase = createContext(IMAGE_BASE);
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
    const base = useContext(ImageBase);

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
        image.src = `${base}${path}`;
        const observer = new ResizeObserver(draw);
        observer.observe(element);
        return () => { observer.disconnect(); image.onload = null; };
    }, [path, base]);

    return <canvas ref={canvas} data-path={path} className={fade ? 'BackdropMosaic-image yatw-img-fade' : 'BackdropMosaic-image'} style={fade ? { animationDuration: '1.8s' } : undefined} />;
}

function Tile({ repeat, index, shown }: { repeat: number; index: number; shown: Shown }) {
    return (
        <div className={`BackdropMosaic-tile BackdropMosaic-tile-${index}`} data-repeat={repeat} data-tile={index}>
            {!!shown.previous && <Picture key={`previous-${shown.previous}`} path={shown.previous} fade={false} />}
            {!!shown.current && <Picture key={shown.current} path={shown.current} fade />}
        </div>
    );
}

const REPEATS = 2;

/**
 * The pictures of every tile of both repeats (repeat r, tile t is number r * count + t), and the timers that change them: one tile
 * at a time, and only while it is in the window. `refresh(r)` gives a whole repeat new pictures at once: used when it has
 * scrolled out of the window, so scrolling keeps bringing in pictures that have not been shown yet.
 */
function useMosaicPictures(count: number, pictures: readonly string[], still: boolean, layer: React.RefObject<HTMLDivElement | null>, base: string) {
    const [shown, setShown] = useState<Shown[]>(() => Array.from({ length: count * REPEATS }, () => EMPTY));
    const pool = useRef(pictures);
    useEffect(() => { pool.current = pictures; }, [pictures]);
    const refreshRepeat = useRef<(repeat: number) => void>(() => undefined);

    useEffect(() => {
        let stopped = false;
        const timers = new Set<ReturnType<typeof setTimeout>>();
        const taken = new Set<string>();
        const seen = new Set<string>();
        const own: string[] = Array.from({ length: count * REPEATS }, () => '');

        const inWindow = (flat: number) => {
            const tile = layer.current?.querySelector(`[data-repeat="${Math.floor(flat / count)}"][data-tile="${flat % count}"]`);
            if (!tile) { return false; }
            const box = tile.getBoundingClientRect();
            return box.bottom > 0 && box.top < window.innerHeight;
        };

        const assign = (flat: number) => {
            const next = pickBackdrop(pool.current, taken, own[flat], seen);
            if (!next) { return; }
            // Reserve it now so another tile does not pick it while it downloads
            taken.add(next);
            seen.add(next);
            const image = new Image();
            image.onload = () => {
                if (stopped) { return; }
                taken.delete(own[flat]);
                own[flat] = next;
                setShown((all) => all.map((tile, at) => at === flat ? { current: next, previous: tile.current } : tile));
            };
            image.onerror = () => taken.delete(next);
            image.src = `${base}${next}`;
        };

        const change = (flat: number) => {
            if (stopped) { return; }
            // Only a tile that can be seen changes; the others get new pictures when their repeat comes round (refresh)
            if (!document.hidden && (!own[flat] || inWindow(flat))) { assign(flat); }
            if (!still) { timers.add(setTimeout(() => change(flat), CHANGE_EVERY_MS + (flat % count) * STAGGER_MS)); }
        };

        for (let flat = 0; flat < count * REPEATS; flat++) {
            // The repeat below the window starts a moment after the first
            const delay = (flat % count) * FIRST_PICTURE_STAGGER_MS + Math.floor(flat / count) * 400;
            timers.add(setTimeout(() => change(flat), delay));
        }
        refreshRepeat.current = (repeat) => { for (let tile = 0; tile < count; tile++) { assign(repeat * count + tile); } };
        return () => { stopped = true; timers.forEach(clearTimeout); refreshRepeat.current = () => undefined; };
    }, [count, still, layer, base]);

    const refresh = useCallback((repeat: number) => refreshRepeat.current(repeat), []);
    return { shown, refresh };
}

/**
 * Moves the pictures up slower than the page scrolls (see parallaxOffset), and says each time the pattern has gone round
 * (`onWrap(times, before)`; `before` is null the first time). Does nothing in Calm mode.
 */
function useMosaicParallax(layer: React.RefObject<HTMLDivElement | null>, still: boolean, onWrap: (times: number, before: number | null) => void) {
    const wrapped = useRef(onWrap);
    useEffect(() => { wrapped.current = onWrap; });

    useEffect(() => {
        const element = layer.current;
        const first = element?.firstElementChild as HTMLElement | null;
        if (!element || !first || still) { return; }
        let period = first.offsetHeight;
        let frame = 0;
        let times: number | null = null;
        const update = () => {
            frame = 0;
            element.style.setProperty('--mosaic-y', `${Math.round(parallaxOffset(window.scrollY, period, PARALLAX_SPEED))}px`);
            const now = wrapCount(window.scrollY, period, PARALLAX_SPEED);
            if (now !== times) { const before = times; times = now; wrapped.current(now, before); }
        };
        const onScroll = () => { if (!frame) { frame = requestAnimationFrame(update); } };
        const observer = new ResizeObserver(() => { period = first.offsetHeight; if (!frame) { frame = requestAnimationFrame(update); } });
        observer.observe(first);
        frame = requestAnimationFrame(update);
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
    /** What each path is appended to to get the picture's address: TMDB's image server unless a story or test supplies its own */
    imageBase?: string;
}

/**
 * Behind the list of shows: the shows' own backdrop pictures in tiles of different sizes. A band with two small pictures beside
 * a large one is followed by a band with the large one on the other side; on a phone each band is one picture. Each tile fades to
 * another picture every few seconds, and as the page scrolls the pictures drift past more slowly than the cards (parallax). Each
 * time a repeat of the pattern has scrolled out of the window it gets new pictures, so scrolling through a long list keeps
 * showing pictures that were not shown before. Decorative only (hidden from assistive technology). In Calm mode the pictures stay put.
 */
export default function BackdropMosaic({ backdropPaths, imageBase = IMAGE_BASE }: BackdropMosaicProps) {
    const wide = useSyncExternalStore(subscribeWide, isWide, () => true);
    const pictures = useMemo(() => [...new Set(backdropPaths.filter((path): path is string => !!path))], [backdropPaths]);
    if (savesData() || !pictures.length) { return null; }
    // Keyed by the tile count: turning a tablet around starts the other pattern from scratch
    return <Mosaic key={tileCountFor(wide)} count={tileCountFor(wide)} pictures={pictures} imageBase={imageBase} />;
}

function Mosaic({ count, pictures, imageBase }: { count: number; pictures: readonly string[]; imageBase: string }) {
    const calm = useCalmMotion();
    const layer = useRef<HTMLDivElement>(null);
    const [times, setTimes] = useState(0);
    const { shown, refresh } = useMosaicPictures(count, pictures, calm, layer, imageBase);
    const onWrap = useCallback((now: number, before: number | null) => {
        // Scrolling down: the repeat that was below the window is now on top, and the one that left the top is the one to refill. Up: the reverse.
        if (before !== null) { refresh(now > before ? (now + 1) % REPEATS : now % REPEATS); }
        setTimes(now);
    }, [refresh]);
    useMosaicParallax(layer, calm, onWrap);

    // The two repeats swap places each time the pattern goes round, so the one that scrolled off the top moves to the bottom
    const order = times % 2 === 0 ? [0, 1] : [1, 0];
    return (
        <ImageBase.Provider value={imageBase}>
        <div className="BackdropMosaic" aria-hidden="true" data-testid="backdrop-mosaic">
            <div className="BackdropMosaic-layer" ref={layer}>
                {order.map((repeat) => (
                    <div className="BackdropMosaic-repeat" key={repeat}>
                        {Array.from({ length: count }, (_, index) => <Tile key={index} repeat={repeat} index={index} shown={shown[repeat * count + index]} />)}
                    </div>
                ))}
            </div>
        </div>
        </ImageBase.Provider>
    );
}
