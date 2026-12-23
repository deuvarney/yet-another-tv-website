/// <reference lib="webworker" />
/**
 * The service worker: it makes the site installable and lets pages you have already seen open without a connection.
 *
 *  - The app (scripts, styles, icons, index.html) is saved when the worker installs, so the site opens instantly.
 *  - Opening any address of the app is answered with index.html, because the pages are drawn in the browser.
 *  - Visitors with their own key: TMDB answers are used live and saved as a fallback for a day.
 *  - Demo mode: the snapshot files are shown from the saved copy while a fresh one is fetched.
 *
 * A new version waits until the visitor chooses to reload (see UpdateNotice), so a page is never swapped out under them.
 */
import { createHandlerBoundToURL, cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { CACHE_NAMES, LIMITS, isAppPage, isDemoData, isTmdbApi } from './sw/routes';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<string | { url: string; revision: string | null }> };

const BASE = import.meta.env.BASE_URL;

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

registerRoute(
    ({ request, url }) => request.mode === 'navigate' && isAppPage(url, self.location.origin, BASE),
    createHandlerBoundToURL(`${BASE}index.html`),
);

// Posters and backdrops are deliberately NOT handled here. The browser's own cache already keeps them (TMDB serves them as fresh
// for a year), and routing every image through the worker made posters arrive 3 to 4 times later while scrolling the home page
// (measured: 90th percentile 70 ms -> 270 ms), which showed as cards popping in. Pages you have seen still show their posters offline.

registerRoute(
    ({ url }) => isTmdbApi(url),
    new NetworkFirst({
        cacheName: CACHE_NAMES.api,
        networkTimeoutSeconds: LIMITS.api.networkTimeoutSeconds,
        plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: LIMITS.api.maxEntries, maxAgeSeconds: LIMITS.api.maxAgeSeconds, purgeOnQuotaError: true })],
    }),
);

registerRoute(
    ({ url }) => isDemoData(url, self.location.origin, BASE),
    new StaleWhileRevalidate({
        cacheName: CACHE_NAMES.demo,
        plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: LIMITS.demo.maxEntries, maxAgeSeconds: LIMITS.demo.maxAgeSeconds, purgeOnQuotaError: true })],
    }),
);

// The page asks for the update (UpdateNotice); until then a new worker waits
self.addEventListener('message', (event) => {
    if (event.data?.type === 'SKIP_WAITING') { void self.skipWaiting(); }
});

// An earlier version also kept posters here; free that space on the devices that have it
self.addEventListener('activate', (event) => {
    event.waitUntil(caches.delete(CACHE_NAMES.retiredImages));
});
