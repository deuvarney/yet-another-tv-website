/// <reference lib="webworker" />
/**
 * The service worker: it makes the site installable and lets pages you have already seen open without a connection.
 *
 *  - The app (scripts, styles, icons, index.html) is saved when the worker installs, so the site opens instantly.
 *  - Opening any address of the app is answered with index.html, because the pages are drawn in the browser.
 *  - Posters and backdrops are saved as you look at them (up to 200, for 30 days).
 *  - Visitors with their own key: TMDB answers are used live and saved as a fallback for a day.
 *  - Demo mode: the snapshot files are shown from the saved copy while a fresh one is fetched.
 *
 * A new version waits until the visitor chooses to reload (see UpdateNotice), so a page is never swapped out under them.
 */
import { createHandlerBoundToURL, cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { CACHE_NAMES, LIMITS, isAppPage, isDemoData, isImage, isTmdbApi } from './sw/routes';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<string | { url: string; revision: string | null }> };

const BASE = import.meta.env.BASE_URL;

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

registerRoute(
    ({ request, url }) => request.mode === 'navigate' && isAppPage(url, self.location.origin, BASE),
    createHandlerBoundToURL(`${BASE}index.html`),
);

// Images are requested without CORS (an <img> tag), which would give an "opaque" answer that browsers count as several
// megabytes each. The CDN allows CORS, so ask for it that way and keep a real, correctly sized copy.
const askWithCors = { requestWillFetch: async ({ request }: { request: Request }) => new Request(request.url, { mode: 'cors', credentials: 'omit' }) };

registerRoute(
    ({ url }) => isImage(url),
    new CacheFirst({
        cacheName: CACHE_NAMES.images,
        plugins: [askWithCors, new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: LIMITS.images.maxEntries, maxAgeSeconds: LIMITS.images.maxAgeSeconds, purgeOnQuotaError: true })],
    }),
);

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
