import { createLocalStore } from './localStore';

/** A show on the watchlist: what is needed to list it with no request (it may be offline) */
export interface WatchlistShow { id: number; name: string }

/** More than this is not a watchlist, and every show on it is a request when the calendar opens */
export const MAX_WATCHLIST = 100;

export function addToWatchlist(list: readonly WatchlistShow[], show: WatchlistShow): WatchlistShow[] {
    if (!Number.isInteger(show.id) || show.id <= 0 || list.some((item) => item.id === show.id)) { return [...list]; }
    return [...list, { id: show.id, name: show.name }].slice(-MAX_WATCHLIST);
}

export function removeFromWatchlist(list: readonly WatchlistShow[], id: number): WatchlistShow[] {
    return list.filter((item) => item.id !== id);
}

/** What was found in storage as a valid list (oldest first): version 1 only, shows with a whole-number id, no repeats. Anything else gives an empty list. */
export function readWatchlist(parsed: unknown): WatchlistShow[] {
    if (!parsed || typeof parsed !== 'object' || (parsed as { v?: unknown }).v !== 1) { return []; }
    const shows = (parsed as { shows?: unknown }).shows;
    if (!Array.isArray(shows)) { return []; }
    const list: WatchlistShow[] = [];
    for (const item of shows) {
        const { id, name } = (item ?? {}) as { id?: unknown; name?: unknown };
        if (typeof id === 'number' && Number.isInteger(id) && id > 0 && !list.some((other) => other.id === id)) {
            list.push({ id, name: typeof name === 'string' ? name.slice(0, 200) : '' });
        }
    }
    return list.slice(-MAX_WATCHLIST);
}

const store = createLocalStore<WatchlistShow[]>('watchlist', readWatchlist, [], (shows) => ({ v: 1, shows }));

export const watchlist = {
    add: (show: WatchlistShow) => store.set(addToWatchlist(store.get(), show)),
    remove: (id: number) => store.set(removeFromWatchlist(store.get(), id)),
};

/** The watchlist saved on this device (in the order shows were added), and the ways to change it. Components use `useWatchlist` (src/hooks), which also knows about the demo's list. */
export function useSavedWatchlist() {
    const shows = store.use();
    return { shows, has: (id: number) => shows.some((item) => item.id === id), ...watchlist };
}
