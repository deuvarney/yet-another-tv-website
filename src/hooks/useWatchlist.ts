import { useAppSelector } from '@/hooks/redux';
import { selectIsDemoMode } from '@/uiComponents/AppContainer/selectors';
import { useDemoWatchlist } from '@/services/demo/demoWatchlist';
import { useSavedWatchlist, type WatchlistShow } from '@/utils/watchlist';

/**
 * The watchlist the page should use. With a key (or in a demo with no example list) it is the one saved on this device, which can be
 * changed. In demo mode with an example list (picked when the snapshot is built, so the calendar has something to show) it is that
 * list, fixed: `isLocked`, and adding or removing does nothing. The visitor's own saved list is left alone, and is back as soon as they
 * add a key.
 */
export function useWatchlist() {
    const isDemo = useAppSelector(selectIsDemoMode);
    const saved = useSavedWatchlist();
    const demo = useDemoWatchlist(isDemo);

    if (demo.status === 'ready') {
        const shows: readonly WatchlistShow[] = demo.shows;
        return { shows, has: (id: number) => shows.some((item) => item.id === id), add: () => undefined, remove: () => undefined, isLocked: true, isLoading: false };
    }
    // In demo mode the answer is not known yet: no list rather than the saved one, so nothing flashes and the calendar does not ask twice
    if (demo.status === 'loading' && isDemo) {
        const shows: readonly WatchlistShow[] = [];
        return { shows, has: () => false, add: () => undefined, remove: () => undefined, isLocked: true, isLoading: true };
    }
    return { shows: saved.shows, has: saved.has, add: saved.add, remove: saved.remove, isLocked: false, isLoading: false };
}
