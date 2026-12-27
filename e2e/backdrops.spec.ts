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

    // The drift is a CSS scroll-driven animation in browsers that have them (the compositor moves the pictures in step with the page, not a
    // script on every scroll), and a script that writes --mosaic-y elsewhere. Either way the picture is where parallaxOffset puts it.
    const SPEED = 0.3;
    /** A page tall enough to go round the pattern several times: the made-up list is short, and the mosaic only reads window.scrollY and the repeat's height */
    async function tallPage(page: Page) {
        await manyShows(page, 60);
        await page.goto('./');
        await expect(page.locator('.BackdropMosaic-tile').first()).toBeAttached();
        await page.evaluate(() => { const spacer = document.createElement('div'); spacer.style.height = '20000px'; document.body.append(spacer); });
    }
    /** How far the layer sits from the top of the window, the repeat's height, and where the scroll is */
    const layerState = (page: Page) => page.evaluate(() => {
        const layer = document.querySelector('.BackdropMosaic-layer') as HTMLElement;
        const repeat = (layer.firstElementChild as HTMLElement).getBoundingClientRect().height;
        return { top: layer.getBoundingClientRect().top, period: repeat, offsetHeight: (layer.firstElementChild as HTMLElement).offsetHeight, scrollY: window.scrollY };
    });
    /** The sawtooth the layer must follow (the same as parallaxOffset): up at 0.3 of the scroll, starting over after one period */
    const sawtooth = (scrollY: number, period: number) => -((scrollY * SPEED) % period);
    /** The layer is where the sawtooth puts it for the scroll position the page has reached (it follows a frame or so after scrollTo) */
    const expectLayerAtScroll = (page: Page, period: number, scrollY: number) => expect.poll(async () => {
        const now = await layerState(page);
        return now.scrollY === scrollY ? Math.abs(now.top - sawtooth(now.scrollY, period)) : Infinity;
    }, { message: `layer position at scroll ${scrollY}` }).toBeLessThan(1);
    async function expectFollowsSawtooth(page: Page, period: 'rect' | 'rounded') {
        const first = await layerState(page);
        const p = period === 'rect' ? first.period : first.offsetHeight;
        const trip = p / SPEED;
        // Top, a few px into the first trip, either side of the first two wraps (going down), and back up across the second wrap
        for (const y of [0, 400, Math.round(trip) - 30, Math.round(trip) + 30, Math.round(2 * trip) - 5, Math.round(2 * trip) + 700, Math.round(trip) + 30, Math.round(trip) - 30, 200]) {
            await page.evaluate((to) => window.scrollTo(0, to), y);
            await expectLayerAtScroll(page, p, y);
            expect((await layerState(page)).scrollY).toBeCloseTo(y, 0);
        }
    }
    const layerAnimations = (page: Page) => page.evaluate(() => document.getAnimations().filter((animation) => (animation.effect as KeyframeEffect | null)?.target?.classList.contains('BackdropMosaic-layer')).map((animation) => ({ timeline: animation.timeline?.constructor.name ?? null, name: (animation as CSSAnimation).animationName, state: animation.playState })));

    test('the drift is a scroll-driven animation, so the browser moves the pictures in step with the page', async ({ page }) => {
        await tallPage(page);
        await expect(page.locator('.BackdropMosaic-layer')).toHaveAttribute('data-driver', 'scroll');
        expect(await layerAnimations(page)).toEqual([{ timeline: 'ScrollTimeline', name: 'yatw-mosaic-drift', state: 'running' }]);
        // No script writes the offset on scroll
        expect(await page.locator('.BackdropMosaic-layer').evaluate((el) => el.style.getPropertyValue('--mosaic-y'))).toBe('');
        await expectFollowsSawtooth(page, 'rect');
        expect(await page.locator('.BackdropMosaic-layer').evaluate((el) => el.style.getPropertyValue('--mosaic-y'))).toBe('');
    });

    test('the repeats swap at each wrap without the pictures jumping', async ({ page }) => {
        await tallPage(page);
        const tileAtCentre = () => page.evaluate(() => {
            const x = innerWidth / 2, y = innerHeight * 0.45;
            // The tile whose middle is nearest the point (the point itself can fall in the gap between two bands)
            const tile = [...document.querySelectorAll<HTMLElement>('.BackdropMosaic-tile')].filter((el) => { const r = el.getBoundingClientRect(); return r.left <= x && r.right >= x; })
                .sort((a, b) => { const mid = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - y); }; return mid(a) - mid(b); })[0];
            return { repeat: tile?.dataset.repeat, tile: tile?.dataset.tile, top: tile?.getBoundingClientRect().top ?? 0, first: (document.querySelector('.BackdropMosaic-repeat .BackdropMosaic-tile') as HTMLElement).dataset.repeat };
        });
        const { period } = await layerState(page);
        const boundary = Math.ceil(period / SPEED);
        await page.evaluate((to) => window.scrollTo(0, to), boundary - 4);
        await expectLayerAtScroll(page, period, boundary - 4);
        const before = await tileAtCentre();
        await page.evaluate((to) => window.scrollTo(0, to), boundary + 4);
        await expectLayerAtScroll(page, period, boundary + 4);
        // The repeats have swapped places (the first in the layer is the other one)...
        await expect.poll(async () => (await tileAtCentre()).first).not.toBe(before.first);
        const after = await tileAtCentre();
        // ...yet the same tile is under the same point, 8px of scrolling (2.4px of drift) further on
        expect([after.repeat, after.tile]).toEqual([before.repeat, before.tile]);
        expect(before.top - after.top).toBeCloseTo(8 * SPEED, 0);
        // and back up across it
        await page.evaluate((to) => window.scrollTo(0, to), boundary - 4);
        await expectLayerAtScroll(page, period, boundary - 4);
        await expect.poll(async () => (await tileAtCentre()).first).toBe(before.first);
        const back = await tileAtCentre();
        expect([back.repeat, back.tile]).toEqual([before.repeat, before.tile]);
    });

    test('keeps the drift right when the mosaic is built while the page is already scrolled', async ({ page }) => {
        test.skip(!wide(), 'the mosaic is rebuilt by crossing the width where the pattern changes');
        await tallPage(page);
        const { period } = await layerState(page);
        await page.evaluate((to) => window.scrollTo(0, to), Math.round(2 * period / SPEED + 500));
        await expectFollowsSawtooth(page, 'rect');
        // A narrower window uses the phone's pattern, so the mosaic is built again, at this scroll position
        await page.setViewportSize({ width: 600, height: 900 });
        await expect(page.locator('.BackdropMosaic-tile')).toHaveCount(4);
        await page.setViewportSize({ width: 1280, height: 720 });
        await expect(page.locator('.BackdropMosaic-tile')).toHaveCount(12);
        await page.evaluate((to) => window.scrollTo(0, to), 7000);
        await expectFollowsSawtooth(page, 'rect');
    });

    test('a browser without scroll-driven animations keeps the script-driven drift, at the same positions', async ({ page }) => {
        await page.addInitScript(() => {
            const supports = CSS.supports.bind(CSS);
            CSS.supports = ((...args: [string, string?]) => String(args[0]).includes('animation-timeline') ? false : (supports as (...a: unknown[]) => boolean)(...args)) as typeof CSS.supports;
        });
        await tallPage(page);
        await expect(page.locator('.BackdropMosaic-layer')).toHaveAttribute('data-driver', 'js');
        expect(await layerAnimations(page)).toEqual([]);
        await expectFollowsSawtooth(page, 'rounded');
        expect(await page.locator('.BackdropMosaic-layer').evaluate((el) => el.style.getPropertyValue('--mosaic-y'))).not.toBe('');
    });

    test('Calm mode (chosen in Settings): no animation on the layer, and the pictures do not move', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
        await tallPage(page);
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'on');
        await expect(page.locator('.BackdropMosaic-layer')).toHaveAttribute('data-driver', 'still');
        expect(await layerAnimations(page)).toEqual([]);
        for (const y of [500, 4000, 9000]) {
            await page.evaluate((to) => window.scrollTo(0, to), y);
            await expect.poll(async () => (await layerState(page)).scrollY).toBe(y);
            await page.waitForTimeout(100);
            expect((await layerState(page)).top).toBe(0);
        }
        expect(await layerAnimations(page)).toEqual([]);
    });

    test('a device that asks for reduced motion is still, unless Calm mode was switched off in Settings', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(() => localStorage.setItem('calmMode', '0'));
        await tallPage(page);
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'off');
        // The global Calm rules (0.01ms animations) must not freeze or flatten the scroll-driven animation when Calm is off
        await expect(page.locator('.BackdropMosaic-layer')).toHaveAttribute('data-driver', 'scroll');
        await expectFollowsSawtooth(page, 'rect');
    });

    test('with only a few shows the tiles reuse them rather than stay empty', async ({ page }) => {
        await page.goto('./');
        await page.clock.runFor(3000);
        await expect.poll(async () => (await pictures(page)).every(Boolean)).toBe(true);
    });
});
