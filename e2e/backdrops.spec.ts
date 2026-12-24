import type { Page } from '@playwright/test';
import { snapshot } from './support/snapshot';
import { expect, test } from './support/test';

type Json = Record<string, unknown>;

// The made-up snapshot has three shows. A mosaic needs more pictures than tiles to have anything to change to (and a long page to
// scroll), so the home lists get this many.
async function manyShows(page: Page, count = 12) {
    const files = snapshot();
    const base = (files['trending/1.json'] as { results: Json[] }).results[0];
    const results = Array.from({ length: count }, (_, index) => ({ ...base, id: 7000 + index, name: `Filler show ${index + 1}`, backdrop_path: `/filler${index + 1}.jpg`, poster_path: `/fillerposter${index + 1}.jpg` }));
    const body = { page: 1, total_pages: 1, total_results: results.length, results };
    await page.route('**/demo-data/trending/1.json', (route) => route.fulfill({ json: body }));
    await page.route('**/demo-data/popular/1.json', (route) => route.fulfill({ json: body }));
}

const wide = () => test.info().project.name === 'desktop';
/** Tiles in one repeat of the pattern: two bands of three on a wide screen, two single pictures on a phone */
const tilesPerRepeat = () => (wide() ? 6 : 2);

/**
 * The picture each tile of the first repeat shows now. (A picture is drawn on a canvas, so what identifies it is the TMDB path
 * the tile was given: read from the data attribute.)
 */
const pictures = (page: Page) => page.locator('.BackdropMosaic-repeat:first-child .BackdropMosaic-tile').evaluateAll((tiles) => tiles.map((tile) => (tile.lastElementChild as HTMLElement | null)?.dataset.path ?? ''));

const layerOffset = (page: Page) => page.locator('.BackdropMosaic-layer').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);

test.describe('backdrop mosaic behind the show list', () => {
    test('is decorative and has a picture in every tile, none repeated while there are enough pictures', async ({ page }) => {
        await manyShows(page, 30);
        await page.goto('./');
        await expect(page.getByTestId('backdrop-mosaic')).toHaveAttribute('aria-hidden', 'true');
        // Drawn twice (one repeat after the other) so the parallax can start over unseen
        await expect(page.locator('.BackdropMosaic-tile')).toHaveCount(tilesPerRepeat() * 2);
        await page.clock.runFor(3000); // the first pictures arrive one tile after another
        await expect.poll(async () => (await pictures(page)).filter(Boolean).length).toBe(tilesPerRepeat());
        const shown = await pictures(page);
        expect(shown.every((picture) => picture.startsWith('/filler'))).toBe(true);
        expect(new Set(shown).size).toBe(shown.length);
    });

    test('a wide screen alternates bands: two small pictures beside a large one, then the large one on the other side', async ({ page }) => {
        test.skip(!wide(), 'the phone has one picture per band');
        await manyShows(page);
        await page.goto('./');
        await expect(page.locator('.BackdropMosaic-tile')).toHaveCount(12);
        const boxes = await page.locator('.BackdropMosaic-repeat:first-child .BackdropMosaic-tile').evaluateAll((tiles) => tiles.map((tile) => { const { left, top, width, height } = tile.getBoundingClientRect(); return { left, top, width, height }; }));
        expect(boxes).toHaveLength(6);
        const [smallA, smallB, largeA, largeB, smallC, smallD] = boxes;
        // Band 1: two small pictures stacked on the left, one large on the right
        expect(smallA.left).toBeLessThan(largeA.left);
        expect(smallA.left).toBeCloseTo(smallB.left, 0);
        expect(smallB.top).toBeGreaterThan(smallA.top);
        expect(largeA.width).toBeGreaterThan(smallA.width * 1.5);
        expect(largeA.height).toBeGreaterThan(smallA.height * 1.5);
        // Band 2 (below): the large one on the left, two small on the right
        expect(largeB.top).toBeGreaterThan(largeA.top + largeA.height - 1);
        expect(largeB.left).toBeLessThan(smallC.left);
        expect(smallC.left).toBeCloseTo(smallD.left, 0);
        expect(smallD.top).toBeGreaterThan(smallC.top);
    });

    test('tiles take turns changing picture, never two on the same one', async ({ page }) => {
        await manyShows(page, 30);
        await page.goto('./');
        await page.clock.runFor(3000);
        await expect.poll(async () => (await pictures(page)).every(Boolean)).toBe(true);
        const before = await pictures(page);

        await page.clock.runFor(8000);
        await expect.poll(async () => (await pictures(page)).filter((picture, index) => picture !== before[index]).length).toBeGreaterThan(0);
        const after = await pictures(page);
        expect(new Set(after).size, 'no picture on two tiles at once').toBe(after.length);
    });

    test('the pictures drift past more slowly than the page when it scrolls', async ({ page }) => {
        await manyShows(page, 60);
        await page.goto('./');
        await expect(page.locator('.BackdropMosaic-tile').first()).toBeAttached();
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(2500);
        expect(await layerOffset(page)).toBe(0);
        await page.evaluate(() => window.scrollTo(0, 1000));
        // Fixed to the window: it does not scroll away with the page (it once did, because the page's rise-in animation left a transform behind)
        await expect.poll(() => page.getByTestId('backdrop-mosaic').evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0);
        await expect.poll(() => layerOffset(page)).toBeLessThan(-100);
        const moved = await layerOffset(page);
        expect(Math.abs(moved), 'moves, but slower than the page (1000px)').toBeLessThan(500);
    });

    test('scrolling on keeps bringing in pictures that were not shown before', async ({ page }) => {
        await manyShows(page, 150);
        await page.goto('./');
        await page.clock.runFor(3000);
        const allPaths = () => page.locator('.BackdropMosaic canvas').evaluateAll((canvases) => [...new Set(canvases.map((canvas) => (canvas as HTMLElement).dataset.path ?? ''))].filter(Boolean));
        await expect.poll(async () => (await allPaths()).length).toBeGreaterThanOrEqual(tilesPerRepeat() * 2);
        const before = new Set(await allPaths());

        // Far enough for the pattern to go round once or twice: the repeat that left the window is given new pictures
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(6000);
        for (const y of [1500, 3000, 4500, 6000]) {
            await page.evaluate((to) => window.scrollTo(0, to), y);
            await page.waitForTimeout(150);
        }
        await expect.poll(async () => (await allPaths()).filter((path) => !before.has(path)).length).toBeGreaterThanOrEqual(tilesPerRepeat());
        // ...and each of them is on show for the first time: none is a repeat of the ones that were there
        const after = await page.locator('.BackdropMosaic-repeat').evaluateAll((repeats) => repeats.map((repeat) => [...repeat.querySelectorAll('.BackdropMosaic-tile')].map((tile) => (tile.lastElementChild as HTMLElement | null)?.dataset.path ?? '')));
        const flat = after.flat();
        expect(new Set(flat).size, 'no picture twice in the window').toBe(flat.length);
    });

    test('stays still in Calm mode: no change of picture, no parallax', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await manyShows(page, 60);
        await page.goto('./');
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'on');
        await page.clock.runFor(3000);
        await expect.poll(async () => (await pictures(page)).every(Boolean)).toBe(true);
        const before = await pictures(page);
        await page.clock.runFor(30000);
        await page.evaluate(() => window.scrollTo(0, 1000));
        await page.waitForTimeout(500);
        expect(await pictures(page)).toEqual(before);
        expect(await layerOffset(page)).toBe(0);
    });

    test('with only a few shows the tiles reuse them rather than stay empty', async ({ page }) => {
        await page.goto('./');
        await page.clock.runFor(3000);
        await expect.poll(async () => (await pictures(page)).every(Boolean)).toBe(true);
    });
});
