import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

// The picture behind a show, season or episode page (BackgroundPageImages) is a fixed layer the size of the window, and the picture in the
// page's header (PageHero) drifts slower than the page. Both are moved by useParallax: a CSS scroll-driven animation where the browser has
// them (the compositor moves the picture in step with the page), a script that writes --parallax-y elsewhere, and nothing in Calm mode.

const PAGES = [
    { name: 'show', url: 'show/9001' },
    { name: 'season', url: 'show/9001/season/1' },
    { name: 'episode', url: 'show/9001/season/2/episode/1' },
];

/** The made-up pages are short: a spacer makes the page tall enough to scroll through the whole drift (the layer only reads the scroll position) */
async function open(page: Page, url: string) {
    await page.goto(url);
    await expect(page.locator('.BackgroundPageImages-layer')).toBeAttached();
    await expect(page.locator('.page-hero-media')).toBeAttached();
    // While the page rises in (an animated transform) it is the containing block of the fixed layer, so measure after it ends
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.main > *')].every((el) => getComputedStyle(el).transform === 'none'))).toBe(true);
    await page.evaluate(() => { const spacer = document.createElement('div'); spacer.style.height = '6000px'; document.querySelector('.BackgroundPageImages')?.append(spacer); });
}

const layerRect = (page: Page) => page.locator('.BackgroundPageImages-layer').evaluate((el) => { const { top, bottom, height } = el.getBoundingClientRect(); return { top, bottom, height, window: innerHeight }; });
const heroTop = (page: Page) => page.locator('.page-hero-media').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
const layerTop = (page: Page) => page.locator('.BackgroundPageImages-layer').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
const scrollTo = async (page: Page, y: number) => {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
};
/** The animations on the two moving parts, by element and timeline */
const animations = (page: Page) => page.evaluate(() => document.getAnimations()
    .map((animation) => ({ target: (animation.effect as KeyframeEffect | null)?.target as HTMLElement | null, animation }))
    .filter(({ target }) => target?.classList.contains('BackgroundPageImages-layer') || target?.classList.contains('page-hero-media'))
    .map(({ target, animation }) => ({ target: target!.className, timeline: animation.timeline?.constructor.name ?? null, name: (animation as CSSAnimation).animationName })));

// useParallax(0.12, 90) behind the page, useParallax(0.3, 120) in the header
const layerShift = (scrollY: number) => -Math.min(scrollY * 0.12, 90);
const heroShift = (scrollY: number) => Math.min(scrollY * 0.3, 120);

for (const { name, url } of PAGES) {
    test.describe(`${name} page`, () => {
        test('the backdrop is fixed to the window: as tall as the window, not the page, and it does not scroll away', async ({ page }) => {
            await open(page, url);
            const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
            expect(pageHeight).toBeGreaterThan(3000);
            for (const y of [0, 100, 700, 3000]) {
                await scrollTo(page, y);
                const rect = await layerRect(page);
                // The window plus 90px of room to drift into, whatever the length of the page (it was the page's: ~3400px)
                expect(Math.round(rect.height), `layer height at scroll ${y}`).toBe(rect.window + 90);
                // ...and it covers the window at every scroll position: nothing shows below or above it
                await expect.poll(async () => (await layerRect(page)).top, { message: `layer top at scroll ${y}` }).toBeLessThanOrEqual(0.5);
                await expect.poll(async () => (await layerRect(page)).bottom, { message: `layer bottom at scroll ${y}` }).toBeGreaterThanOrEqual(rect.window - 0.5);
                // Its place follows the drift, which is far slower than the scroll: it did move 1:1 (-y) with the page
                expect(Math.abs((await layerRect(page)).top), `layer top at scroll ${y}`).toBeLessThanOrEqual(90.5);
            }
        });

        test('the backdrop keeps its size when the page grows', async ({ page }) => {
            await open(page, url);
            const before = await layerRect(page);
            await page.evaluate(() => { const spacer = document.createElement('div'); spacer.style.height = '9000px'; document.querySelector('.BackgroundPageImages')?.append(spacer); });
            expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(9000);
            expect((await layerRect(page)).height).toBe(before.height);
        });

        test('the drifts are scroll-driven animations, so the browser moves the pictures in step with the page', async ({ page }) => {
            await open(page, url);
            await expect(page.locator('.BackgroundPageImages-layer')).toHaveAttribute('data-driver', 'scroll');
            await expect(page.locator('.page-hero-media')).toHaveAttribute('data-driver', 'scroll');
            const running = await animations(page);
            expect(running).toEqual(expect.arrayContaining([
                { target: 'BackgroundPageImages-layer', timeline: 'ScrollTimeline', name: 'yatw-parallax' },
                { target: 'page-hero-media', timeline: 'ScrollTimeline', name: 'yatw-parallax' },
            ]));
            expect(running).toHaveLength(2);
            for (const y of [0, 200, 400, 640, 750, 900, 4000, 200]) {
                await scrollTo(page, y);
                // Sub-pixel, and capped: the layer's drift ends at 90px (scroll 750), the header's at 120px (scroll 400)
                await expect.poll(async () => Math.abs(await layerTop(page) - layerShift(y)), { message: `backdrop at scroll ${y}` }).toBeLessThan(0.6);
                await expect.poll(async () => Math.abs(await heroTop(page) - heroShift(y)), { message: `header picture at scroll ${y}` }).toBeLessThan(0.6);
            }
            // No script writes the offset on scroll
            expect(await page.locator('.BackgroundPageImages-layer').evaluate((el) => el.style.getPropertyValue('--parallax-y'))).toBe('');
            expect(await page.locator('.page-hero-media').evaluate((el) => el.style.getPropertyValue('--parallax-y'))).toBe('');
        });

        test('a browser without scroll-driven animations keeps the script-driven drift, at the same positions', async ({ page }) => {
            await page.addInitScript(() => {
                const supports = CSS.supports.bind(CSS);
                CSS.supports = ((...args: [string, string?]) => String(args[0]).includes('animation-timeline') ? false : (supports as (...a: unknown[]) => boolean)(...args)) as typeof CSS.supports;
            });
            await open(page, url);
            await expect(page.locator('.BackgroundPageImages-layer')).toHaveAttribute('data-driver', 'js');
            await expect(page.locator('.page-hero-media')).toHaveAttribute('data-driver', 'js');
            expect(await animations(page)).toEqual([]);
            for (const y of [0, 200, 640, 900, 4000, 200]) {
                await scrollTo(page, y);
                // Whole pixels, a frame after the scroll
                await expect.poll(async () => Math.abs(await layerTop(page) - Math.round(layerShift(y))), { message: `backdrop at scroll ${y}` }).toBeLessThan(0.6);
                await expect.poll(async () => Math.abs(await heroTop(page) - Math.round(heroShift(y))), { message: `header picture at scroll ${y}` }).toBeLessThan(0.6);
            }
        });

        test('Calm mode: no animation, and the pictures do not move', async ({ page }) => {
            await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
            await open(page, url);
            await expect(page.locator('html')).toHaveAttribute('data-calm', 'on');
            await expect(page.locator('.BackgroundPageImages-layer')).toHaveAttribute('data-driver', 'still');
            await expect(page.locator('.page-hero-media')).toHaveAttribute('data-driver', 'still');
            for (const y of [400, 4000]) {
                await scrollTo(page, y);
                await page.waitForTimeout(100);
                expect(await layerTop(page)).toBe(0);
                expect(await heroTop(page)).toBe(0);
                // Still fixed to the window
                expect((await layerRect(page)).top).toBe(0);
            }
            expect(await animations(page)).toEqual([]);
        });
    });
}

test('a device that asks for reduced motion is still, unless Calm mode was switched off in Settings', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => localStorage.setItem('calmMode', '0'));
    await open(page, 'show/9001');
    await expect(page.locator('html')).toHaveAttribute('data-calm', 'off');
    await expect(page.locator('.BackgroundPageImages-layer')).toHaveAttribute('data-driver', 'scroll');
    await scrollTo(page, 300);
    await expect.poll(async () => Math.abs(await layerTop(page) - layerShift(300))).toBeLessThan(0.6);
    await expect.poll(async () => Math.abs(await heroTop(page) - heroShift(300))).toBeLessThan(0.6);
});

test('no page keeps a transform on its root once it has risen in (it would hold the fixed layers inside it)', async ({ page }) => {
    for (const url of ['./', 'show/9001', 'show/9001/season/1', 'show/9001/season/2/episode/1', 'tos', 'search?q=harbor']) {
        await page.goto(url);
        await expect(page.locator('.main > *').first()).toBeAttached();
        // An animation that ends in "none" but is held there (fill mode forwards or both) still reads back as an identity matrix
        await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.main > *')].map((el) => getComputedStyle(el).transform).filter((transform) => transform !== 'none')), { message: url }).toEqual([]);
    }
});
