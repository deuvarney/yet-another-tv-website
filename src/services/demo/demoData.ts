/**
 * Demo mode data: a snapshot of TMDB responses generated at deploy time (scripts/buildDemoData.mjs) and served as
 * static files next to the app. Used when a visitor has no API key, so there is something to explore.
 */

const BASE = `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}demo-data/`;

export interface DemoMeta {
    version: number;
    generatedAt: string;
    showCount: number;
    popularPages: number;
    trendingPages: number;
}

/**
 * 'missing': the snapshot has no such file. 'offline': the file could not be fetched because the browser has no connection
 * (it may well be in the snapshot, just not saved on this device yet), which the page must not call "not in the demo".
 */
export type DemoMissReason = 'missing' | 'offline';

export class DemoMissingError extends Error {
    constructor(public readonly path: string, public readonly reason: DemoMissReason = 'missing') {
        super(`Not part of the demo data: ${path}`);
        this.name = 'DemoMissingError';
    }
}

const cache = new Map<string, Promise<unknown>>();

const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** Reads one snapshot file. Rejects with DemoMissingError when it isn't there (also when a dev server answers with its HTML fallback). */
export function fetchDemo<T>(file: string): Promise<T> {
    let pending = cache.get(file) as Promise<T> | undefined;
    if (!pending) {
        pending = fetch(`${BASE}${file}`)
            .then((response) => {
                if (!response.ok) { throw new DemoMissingError(file); }
                return response.json() as Promise<T>;
            })
            .catch((error) => {
                cache.delete(file);
                if (error instanceof DemoMissingError) { throw error; }
                // fetch() itself failing (not a 404, not bad JSON) while the browser says it is offline: nothing is wrong with the file
                throw new DemoMissingError(file, error instanceof TypeError && isOffline() ? 'offline' : 'missing');
            });
        cache.set(file, pending);
    }
    return pending;
}

let metaPromise: Promise<DemoMeta | null> | undefined;

/** Resolves to the snapshot's description, or null when this deployment has no demo data. */
export function loadDemoMeta(): Promise<DemoMeta | null> {
    metaPromise ??= fetchDemo<DemoMeta>('meta.json').catch(() => null);
    return metaPromise;
}

// --- "That isn't in the demo" notices -------------------------------------------------------------------------------

type MissListener = () => void;
const missListeners = new Set<MissListener>();
let lastMiss: { file: string; pathname: string; reason: DemoMissReason } | null = null;

export function reportDemoMiss(file: string, reason: DemoMissReason = 'missing') {
    lastMiss = { file, pathname: window.location.pathname, reason };
    missListeners.forEach((listener) => listener());
}

export function subscribeToDemoMisses(listener: MissListener) {
    missListeners.add(listener);
    return () => { missListeners.delete(listener); };
}

export function getLastDemoMiss() {
    return lastMiss;
}
