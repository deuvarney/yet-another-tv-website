import { useSyncExternalStore } from 'react';

/**
 * A value kept in `localStorage` that React can follow (also when another tab changes it). Bad or old stored data never breaks the
 * page: `read` turns whatever was parsed into a valid value (or returns `empty`), and unreadable text is ignored. When storage is not
 * available (private mode, full) the value lasts for this visit only.
 */
export function createLocalStore<T>(key: string, read: (parsed: unknown) => T, empty: T, serialize: (value: T) => unknown = (value) => value) {
    let cache: T = empty;
    let cachedRaw: string | null | undefined;
    const listeners = new Set<() => void>();

    const rawValue = () => { try { return localStorage.getItem(key); } catch { return null; } };

    function get(): T {
        const raw = rawValue();
        if (raw === cachedRaw) { return cache; }
        cachedRaw = raw;
        try { cache = raw === null ? empty : read(JSON.parse(raw)); } catch { cache = empty; }
        return cache;
    }

    function set(value: T) {
        try { localStorage.setItem(key, JSON.stringify(serialize(value))); } catch { /* storage unavailable: kept for this visit */ }
        cache = value;
        cachedRaw = rawValue();
        listeners.forEach((listener) => listener());
    }

    function subscribe(listener: () => void) {
        listeners.add(listener);
        const onStorage = (event: StorageEvent) => { if (event.key === key || event.key === null) { listener(); } };
        window.addEventListener('storage', onStorage);
        return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage); };
    }

    return {
        get,
        set,
        /** The value, redrawing the component when it changes */
        use: () => useSyncExternalStore(subscribe, get, () => empty),
    };
}
