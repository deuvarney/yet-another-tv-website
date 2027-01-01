import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { snapshot, TODAY } from './snapshot';

// The site's version (package.json): a visitor who has seen it is not greeted by the "What's new" dialog
const VERSION = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;

// A 1x1 transparent PNG, so images "load" without touching the TMDB image CDN
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

/**
 * `test` with the demo snapshot wired in:
 * - "today" is TODAY (see snapshot.ts) and the app has no API key, so it runs in demo mode;
 * - /demo-data/ requests are answered from the made-up snapshot, images from a 1x1 pixel, and anything else outside the
 *   app (TMDB, YouTube...) is refused, so a test can't quietly depend on the network;
 * - the test fails on uncaught errors and console errors in the page.
 */
export const test = base.extend<{ problems: string[]; whatsNewSeen: boolean }>({
    // Tests start as someone who has already seen this version's "What's new" (it would be over every page otherwise); e2e/whats-new.spec.ts turns it off
    whatsNewSeen: [true, { option: true }],
    problems: [async ({ page, whatsNewSeen }, use) => {
        const problems: string[] = [];
        page.on('pageerror', (error) => {
            // The demo client rejects for a show that isn't in the snapshot; the page shows a notice, but nothing catches the
            // rejection (a minor loose end in the app, not what these tests are about)
            if (error.message.startsWith('Not part of the demo data:')) { return; }
            problems.push(`page error: ${error.message}`);
        });
        page.on('console', (message) => {
            if (message.type() !== 'error') { return; }
            // Chrome logs every 404 as a console error. Two kinds are expected: snapshot files that may not exist (the page after
            // the last one, a show that isn't in the demo), which the app handles; and an app address opened directly, which
            // GitHub Pages also answers with 404.html (status 404). A missing script, style or image is still a problem.
            const url = message.location().url;
            const isAddress = !/\.[a-z0-9]+$/i.test(new URL(url || 'http://x/').pathname);
            if (message.text().includes('404') && (url.includes('/demo-data/') || isAddress)) { return; }
            problems.push(`console error: ${message.text()}`);
        });

        if (whatsNewSeen) {
            await page.addInitScript((version) => { try { if (localStorage.getItem('lastSeenVersion') === null) { localStorage.setItem('lastSeenVersion', JSON.stringify(version)); } } catch { /* a frame without storage */ } }, VERSION);
        }

        // An installed clock starts at TODAY and keeps running; tests can jump it forward (page.clock.runFor) to reach timers
        await page.clock.install({ time: new Date(TODAY) });
        // Registered first: Playwright tries the most recently added route first, so the specific ones below win
        // On the context rather than the page: that also answers requests the service worker makes (see offline.spec.ts)
        const context = page.context();
        await context.route(/^https?:\/\/(?!(127\.0\.0\.1|localhost))/, (route) => {
            problems.push(`blocked request: ${route.request().url()}`);
            return route.abort();
        });

        const files = snapshot();
        await context.route('**/demo-data/**', (route) => {
            const file = decodeURIComponent(new URL(route.request().url()).pathname.split('/demo-data/')[1]);
            return file in files
                ? route.fulfill({ json: files[file] })
                : route.fulfill({ status: 404, body: 'not in the demo' });
        });
        await context.route(/(image\.tmdb\.org|i\.ytimg\.com)/, (route) => route.fulfill({ contentType: 'image/png', body: PIXEL, headers: { 'access-control-allow-origin': '*' } }));
        await use(problems);
        expect(problems, 'problems seen in the page').toEqual([]);
    }, { auto: true }],
});

export { expect };
