import { useEffect, useState } from 'react';
import type { WatchlistShow } from '@/utils/watchlist';
import { DemoMissingError, fetchDemo } from './demoData';

/**
 * The demo's example watchlist: shows picked when the snapshot is built (scripts/demoWatchlist.mjs), in `watchlist.json`. A snapshot
 * from before this existed, or with no such file, has none: `null`.
 */
export type DemoWatchlist = readonly WatchlistShow[] | null;

let pending: Promise<DemoWatchlist> | undefined;

export function loadDemoWatchlist(): Promise<DemoWatchlist> {
    pending ??= fetchDemo<{ shows?: unknown }>('watchlist.json').then((file) => {
        const shows = Array.isArray(file.shows) ? file.shows : [];
        const list = shows.flatMap((item): WatchlistShow[] => {
            const { id, name } = (item ?? {}) as { id?: unknown; name?: unknown };
            return typeof id === 'number' && Number.isInteger(id) && id > 0 ? [{ id, name: typeof name === 'string' ? name : '' }] : [];
        });
        return list.length ? list : null;
    }).catch((error) => {
        // Offline with nothing saved: asked again next time. A missing file is an answer (this snapshot has no example list).
        if (!(error instanceof DemoMissingError) || error.reason === 'offline') { pending = undefined; throw error; }
        return null;
    });
    return pending;
}

/** How long after the page settled the example shows are fetched ahead (not while the first screen is still loading) */
const WARM_AFTER_MS = 3000;

/**
 * Asks for each example show's file (the one the calendar reads) a few seconds after the page settled, so the service worker has
 * kept them, and the calendar opens offline. Failures are ignored: it is only a head start.
 */
export function warmDemoWatchlist(list: DemoWatchlist): () => void {
    if (!list?.length) { return () => undefined; }
    const timer = setTimeout(() => { list.forEach((show) => { fetchDemo(`tv/${show.id}.json`).catch(() => undefined); }); }, WARM_AFTER_MS);
    return () => clearTimeout(timer);
}

export type DemoWatchlistState = { status: 'loading' } | { status: 'none' } | { status: 'ready'; shows: readonly WatchlistShow[] };

/** The example list while in demo mode (`active`), once it has loaded. Not in demo mode: always 'none'. */
export function useDemoWatchlist(active: boolean): DemoWatchlistState {
    const [state, setState] = useState<DemoWatchlistState>({ status: 'loading' });
    useEffect(() => {
        if (!active) { return; }
        let cancelled = false;
        let stopWarming = () => undefined as void;
        let retry: (() => void) | undefined;
        const load = () => loadDemoWatchlist()
            .then((list) => {
                if (cancelled) { return; }
                setState(list ? { status: 'ready', shows: list } : { status: 'none' });
                stopWarming = warmDemoWatchlist(list);
            })
            // Offline with nothing saved: the example list is not here yet, so the visitor's own list is used meanwhile, and the example
            // list is asked for again when the connection comes back
            .catch(() => {
                if (cancelled) { return; }
                setState({ status: 'none' });
                retry = () => { if (!cancelled) { load(); } };
                window.addEventListener('online', retry, { once: true });
            });
        load();
        return () => { cancelled = true; stopWarming(); if (retry) { window.removeEventListener('online', retry); } };
    }, [active]);
    return active ? state : { status: 'none' };
}
