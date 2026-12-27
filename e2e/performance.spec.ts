import { expect, test } from './support/test';
import { type Page } from '@playwright/test';

/** Adds up the page's layout shifts (what Google's CLS is made of) until the page has settled */
async function layoutShift(page: Page, path: string, settled: () => Promise<unknown>) {
    await page.addInitScript(() => {
        const w = window as unknown as { __shift: number };
        w.__shift = 0;
        new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) {
                if (!entry.hadRecentInput) { w.__shift += entry.value; }
            }
        }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(path);
    await settled();
    await page.waitForTimeout(1000); // late shifts (images, fonts) still count
    return page.evaluate(() => (window as unknown as { __shift: number }).__shift);
}

// Google calls anything under 0.1 good. Before the demo banner was shown up front, the whole page jumped down by its height
// once demo mode had started, which alone cost 0.1 on every page.
test.describe('layout shift', () => {
    test('home page does not jump around while it loads', async ({ page }) => {
        const shift = await layoutShift(page, './', () => expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible());
        expect(shift).toBeLessThan(0.1);
    });

    test('show page does not jump around while it loads', async ({ page }) => {
        const shift = await layoutShift(page, 'show/9001', () => expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible());
        expect(shift).toBeLessThan(0.1);
    });

    test('a visitor with their own key does not get a demo banner at all', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('tmdbApiKey', '00000000000000000000000000000000'));
        await page.route('https://api.themoviedb.org/**', (route) => route.fulfill({ status: 401, json: { status_message: 'Invalid API key' } }));
        await page.goto('./');
        await expect(page.getByRole('region', { name: 'Demo mode' })).toHaveCount(0);
    });
});

// Every card has a shimmer skeleton that fades out once its poster is shown. If it keeps running after that, a long list repaints
// hundreds of invisible shimmers every frame (measured: ~700 ms of style work per 6 s on 500 cards, and a choppy scroll).
test.describe('home list', () => {
    test('a card stops its shimmer once it has been revealed', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        const revealed = page.locator('.movie-item[data-ready="true"]');
        await expect(revealed.first()).toBeVisible();
        await expect.poll(() => page.evaluate(() => document.getAnimations().filter((animation) => {
            const target = (animation.effect as KeyframeEffect | null)?.target as Element | null | undefined;
            return animation.playState === 'running' && (animation as CSSAnimation).animationName === 'yatw-shimmer'
                && !!target?.matches('.movie-item[data-ready="true"]');
        }).length)).toBe(0);
    });
});

// A blur behind every poster (the rating pill had one) is an offscreen GPU pass per card, and the home list grows to hundreds of them:
// on a 120 Hz display it made scrolling lag. Blurred panels are fine where there is one of them (the header, the toolbar, dialogs).
test.describe('GPU cost of the list', () => {
    test('no poster card has a backdrop blur', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        const blurred = await page.evaluate(() => [...document.querySelectorAll('.movie-item, .movie-item *')]
            .filter((el) => getComputedStyle(el).backdropFilter !== 'none')
            .map((el) => (el as HTMLElement).className));
        expect(blurred, 'elements inside a poster card with a backdrop-filter').toEqual([]);
    });
});
