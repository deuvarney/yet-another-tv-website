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

export class DemoMissingError extends Error {
    constructor(public readonly path: string) {
        super(`Not part of the demo data: ${path}`);
        this.name = 'DemoMissingError';
    }
}

const cache = new Map<string, Promise<unknown>>();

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
                throw error instanceof DemoMissingError ? error : new DemoMissingError(file);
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
let lastMiss: { file: string; pathname: string } | null = null;

export function reportDemoMiss(file: string) {
    lastMiss = { file, pathname: window.location.pathname };
    missListeners.forEach((listener) => listener());
}

export function subscribeToDemoMisses(listener: MissListener) {
    missListeners.add(listener);
    return () => { missListeners.delete(listener); };
}

export function getLastDemoMiss() {
    return lastMiss;
}
