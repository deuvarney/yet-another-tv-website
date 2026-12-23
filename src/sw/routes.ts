/**
 * Which requests the service worker handles, and how long it keeps what it saved. Kept apart from sw.ts so it can be
 * unit tested without a browser.
 */

// The app itself (scripts, styles, icons) is kept by Workbox's precache, which replaces it on every release.
// These are the caches that fill up as you browse.
export const CACHE_NAMES = {
    images: 'tmdb-images',
    api: 'tmdb-api',
    demo: 'demo-data',
} as const;

/** Posters, backdrops and trailer thumbnails */
export function isImage(url: URL): boolean {
    return url.hostname === 'image.tmdb.org' || url.hostname === 'i.ytimg.com';
}

/** Live TMDB requests (visitors with their own key) */
export function isTmdbApi(url: URL): boolean {
    return url.hostname === 'api.themoviedb.org';
}

/** The saved snapshot the demo mode reads, which is built at deploy time and so is not part of the precached files */
export function isDemoData(url: URL, origin: string, base: string): boolean {
    return url.origin === origin && url.pathname.startsWith(`${base}demo-data/`);
}

/**
 * Whether opening this address should show the app. True for the app's own pages; false for files (the sitemap, a missing
 * image) and for the demo snapshot, which are real requests that must not be answered with index.html.
 */
export function isAppPage(url: URL, origin: string, base: string): boolean {
    if (url.origin !== origin || !url.pathname.startsWith(base)) { return false; }
    if (url.pathname.startsWith(`${base}demo-data/`)) { return false; }
    return !/\.[a-z0-9]+$/i.test(url.pathname);
}

/** How much of each kind is kept. Images are the heavy ones, so they are capped by count and age. */
export const LIMITS = {
    images: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
    api: { maxEntries: 100, maxAgeSeconds: 24 * 60 * 60, networkTimeoutSeconds: 5 },
    demo: { maxEntries: 1500, maxAgeSeconds: 14 * 24 * 60 * 60 },
} as const;
