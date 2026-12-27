import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type Page } from '@playwright/test';
import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

// The only tests where the service worker runs (everything else blocks it, see playwright.config.ts)
test.use({ serviceWorkers: 'allow' });

test.describe('installable', () => {
    test('the manifest is linked, scoped to the site, and every icon in it loads at its size', async ({ page }) => {
        await page.goto('./');
        const href = await page.locator('link[rel="manifest"]').getAttribute('href');
        expect(new URL(href!, page.url()).pathname).toBe('/yet-another-tv-website/manifest.webmanifest');

        const manifest = await (await page.request.get(href!)).json();
        expect(manifest).toMatchObject({ name: 'Yet Another TV Website', short_name: 'YATW', display: 'standalone', scope: '/yet-another-tv-website/', start_url: '/yet-another-tv-website/' });
        expect(manifest.icons.map((icon: { sizes: string; purpose?: string }) => `${icon.sizes}${icon.purpose ? ` ${icon.purpose}` : ''}`)).toEqual(['192x192', '512x512', '512x512 maskable']);
        for (const icon of manifest.icons as Array<{ src: string; sizes: string }>) {
            const response = await page.request.get(new URL(icon.src, new URL(href!, page.url())).href);
            expect(response.status(), icon.src).toBe(200);
            const bytes = await response.body();
            expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, icon.src).toBe(icon.sizes);
        }
    });

    test('Chrome itself finds nothing in the way of installing it', async ({ page }) => {
        await page.goto('./');
        await page.evaluate(() => navigator.serviceWorker.ready);
        const session = await page.context().newCDPSession(page);
        // The same check Chrome runs before offering "Install app"
        await expect.poll(async () => (await session.send('Page.getInstallabilityErrors')).installabilityErrors.map((error) => error.errorId)).toEqual([]);
    });

    test('a service worker takes over and saves the app, including the icons', async ({ page }) => {
        await page.goto('./');
        await page.evaluate(() => navigator.serviceWorker.ready);
        const saved = await page.evaluate(async () => {
            const names = await caches.keys();
            const precache = names.find((name) => name.includes('precache'))!;
            return (await (await caches.open(precache)).keys()).map((request) => new URL(request.url).pathname);
        });
        for (const file of ['index.html', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'favicon.ico', 'apple-touch-icon.png']) {
            expect(saved, file).toContain(`/yet-another-tv-website/${file}`);
        }
        // What is not for the app itself stays out
        expect(saved.filter((path) => /og-image|404\.html|demo-data/.test(path))).toEqual([]);
    });
});

test.describe('offline', () => {
    test('pages you have seen open without a connection, and the page says what still works', async ({ page, context }) => {
        // Visit online with the worker in charge: reload once so it controls the page, then open a show
        await page.goto('./');
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.reload();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await page.getByRole('link', { name: /The Lighthouse Keepers/ }).first().click();
        await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible();
        await expect(page.getByRole('status').filter({ hasText: "You're offline" })).toHaveCount(0);

        await context.setOffline(true);

        // Opening the address directly would be a 404 on GitHub Pages without the worker; offline there is no server at all
        await page.goto('show/9001');
        await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible();
        await expect(page.getByRole('status').filter({ hasText: "You're offline" })).toBeVisible();
        await expect(page.getByText('Searching, and shows you haven\'t seen yet, need a connection.')).toBeVisible();
        await expectNoViolations(page);

        // Back online: the notice goes away
        await context.setOffline(false);
        await expect(page.getByRole('status').filter({ hasText: "You're offline" })).toHaveCount(0);
    });

    test('the language you used is still there offline: its translations were saved as they were used', async ({ page, context }) => {
        await page.addInitScript(() => localStorage.setItem('language', 'de'));
        await page.goto('./');
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.reload();
        await expect(page.getByRole('link', { name: /Mondschein-Bäckerei/ })).toBeVisible();
        // The snapshot's translations for this language are in the worker's cache for the demo files
        await expect.poll(() => page.evaluate(async () => (await (await caches.open('demo-data')).keys()).map((request) => new URL(request.url).pathname.split('/demo-data/')[1]))).toContain('translations/de.json');

        await context.setOffline(true);
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Mondschein-Bäckerei/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toHaveCount(0);
    });

    test('with your own key, the answers in the language you used are kept for offline, a language apart', async ({ page, context }) => {
        await page.addInitScript(() => { localStorage.setItem('tmdbApiKey', '00000000000000000000000000000000'); localStorage.setItem('language', 'de'); });
        // On the context, so the service worker's own requests are answered too
        await context.route('https://api.themoviedb.org/**', (route) => {
            const url = new URL(route.request().url());
            if (!/\/(trending\/tv|tv\/popular)/.test(url.pathname)) { return route.fulfill({ json: url.pathname.includes('genre') ? { genres: [] } : {} }); }
            const name = url.searchParams.get('language') === 'de-DE' ? 'Deutsche Serie' : 'English Series';
            return route.fulfill({ json: { page: 1, total_pages: 1, total_results: 1, results: [{ id: 42, name, original_name: name, overview: '', poster_path: null, backdrop_path: null, genre_ids: [18], first_air_date: '2025-01-01', original_language: 'en', origin_country: ['US'], popularity: 1, vote_average: 7, vote_count: 3 }] } });
        });
        await page.goto('./');
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.reload();
        await expect(page.getByRole('link', { name: /Deutsche Serie/ })).toBeVisible();
        // The saved answer is the German one: its address carries the language
        await expect.poll(() => page.evaluate(async () => (await (await caches.open('tmdb-api')).keys()).map((request) => new URL(request.url).searchParams.get('language')))).toContain('de-DE');

        await context.setOffline(true);
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Deutsche Serie/ })).toBeVisible();
    });

    test('a file that does not exist is still missing, not answered with the home page', async ({ page, problems }) => {
        await page.goto('./');
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.reload();
        // fetch() from the page goes through the worker (page.request would not)
        const status = await page.evaluate(async () => (await fetch('no-such-file.png')).status);
        expect(status).toBe(404);
        // Chrome logs every 404 as a console error; this one was asked for on purpose
        problems.splice(0, problems.length, ...problems.filter((problem) => !problem.includes('404')));
    });
});

/**
 * Opens a copy of the build in the page, then "deploys" a new release (a different worker file, as a new build has) and asks the
 * browser to check for it, which it would do on its own at the next visit.
 */
async function openThenDeployNewRelease(page: Page) {
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'yatw-update-'));
    fs.cpSync(path.resolve(import.meta.dirname, '../dist'), copy, { recursive: true });
    const port = 4180 + test.info().parallelIndex; // tests run side by side, each needs its own server
    const server = spawn('node', [path.resolve(import.meta.dirname, 'support/pagesServer.mjs')], { env: { ...process.env, PORT: String(port), DIST_DIR: copy }, stdio: 'ignore' });
    const stop = () => { server.kill(); fs.rmSync(copy, { recursive: true, force: true }); };
    try {
        const site = `http://127.0.0.1:${port}/yet-another-tv-website/`;
        await expect(async () => { expect((await page.request.get(site)).status()).toBe(200); }).toPass();
        await page.goto(site);
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.reload(); // a page is only controlled by the worker from its second visit; a new release has to wait for those
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByText('A new version is ready')).toHaveCount(0);

        fs.appendFileSync(path.join(copy, 'sw.js'), '\n// a newer release\n');
        await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    } catch (error) { stop(); throw error; }
    return stop;
}

test.describe('updates', () => {
    test('a new version is offered, not forced; Reload switches to it', async ({ page }) => {
        const stop = await openThenDeployNewRelease(page);
        try {
            // Offered: the page the visitor is reading stays as it is
            await expect(page.getByText('A new version is ready')).toBeVisible();
            await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
            await expectNoViolations(page);
            expect(await page.evaluate(async () => { const r = (await navigator.serviceWorker.getRegistration())!; return `${!!r.active}${!!r.waiting}`; })).toBe('truetrue');

            const navigated = page.waitForEvent('framenavigated', (frame) => frame === page.mainFrame());
            await page.getByRole('button', { name: 'Reload' }).click();
            await navigated;

            // The new worker is in charge and nothing is waiting any more
            await expect.poll(() => page.evaluate(async () => { const r = (await navigator.serviceWorker.getRegistration())!; return `${!!r.active}${!!r.waiting}`; })).toBe('truefalse');
            await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
            await expect(page.getByText('A new version is ready')).toHaveCount(0);
        } finally { stop(); }
    });

    test('"Not now" puts the offer away without reloading', async ({ page }) => {
        const stop = await openThenDeployNewRelease(page);
        try {
            await expect(page.getByText('A new version is ready')).toBeVisible();
            await page.getByRole('button', { name: 'Not now' }).click();
            await expect(page.getByText('A new version is ready')).toHaveCount(0);
            await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        } finally { stop(); }
    });
});
