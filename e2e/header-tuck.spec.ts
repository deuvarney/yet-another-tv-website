import type { Page } from '@playwright/test';
import { snapshot } from './support/snapshot';
import { expect, test } from './support/test';

// Issue #89: on a phone, the home page's header tucks its search row away while you scroll down and brings it back on a small scroll
// up, together with the Popular/Trending toolbar (same headroom behaviour). The header keeps its height: the row is clipped, not
// removed, so nothing stuck under the header moves. Wider screens are unchanged.

type Json = Record<string, unknown>;
const PHONE = { width: 390, height: 844 };

/** A list long enough to scroll (the made-up snapshot has three shows) */
async function longList(page: Page) {
    const base = (snapshot()['trending/1.json'] as { results: Json[] }).results[0];
    await page.route('**/demo-data/trending/*.json', (route) => {
        const number = Number(route.request().url().match(/trending\/(\d+)\.json/)![1]);
        if (number > 3) { return route.fulfill({ status: 404, body: 'not in the demo' }); }
        const results = Array.from({ length: 20 }, (_, index) => {
            const id = 10000 + number * 100 + index;
            return { ...base, id, name: `Long list show ${id}`, poster_path: `/poster${id}.jpg`, backdrop_path: `/backdrop${id}.jpg` };
        });
        return route.fulfill({ json: { page: number, total_pages: 3, total_results: 60, results } });
    });
}

async function home(page: Page, viewport: { width: number; height: number }) {
    await longList(page);
    await page.setViewportSize(viewport);
    await page.goto('./');
    await expect(page.locator('.movie-item').first()).toBeVisible();
    // (No `settled()`: on a wide screen the list's reveal animations keep running longer than the test needs to wait)
}

const input = (page: Page) => page.locator('.app-header-slot-search input[type=search]');
/** Would a tap at the middle of this element reach it? (A clipped-away part of the header does not take taps.) */
const reachable = (page: Page, selector: string) => page.evaluate((query) => {
    const element = document.querySelector(query)!;
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return !!hit && element.contains(hit);
}, selector);
const searchReachable = (page: Page) => reachable(page, '.app-header-slot-search input[type=search]');
const logoReachable = (page: Page) => reachable(page, '.app-header-logo');
const headerHeight = async (page: Page) => (await page.locator('.app-header').boundingBox())!.height;
const cssHeight = (page: Page) => page.evaluate(() => document.documentElement.style.getPropertyValue('--app-header-height'));
const scrollBy = async (page: Page, delta: number) => {
    // Real wheel input, a bit at a time: the headroom looks at the direction of the scroll
    for (let done = 0; done < Math.abs(delta); done += 100) {
        await page.mouse.wheel(0, Math.sign(delta) * Math.min(100, Math.abs(delta) - done));
        await page.waitForTimeout(30);
    }
};
const scrolledTo = (page: Page) => page.evaluate(() => Math.round(scrollY));

test.describe('on a phone', () => {
    test('the search row tucks away while scrolling down and returns on a small scroll up, the header keeping its height', async ({ page }) => {
        await home(page, PHONE);
        const height = await headerHeight(page);
        const variable = await cssHeight(page);
        expect(await searchReachable(page)).toBe(true);

        await scrollBy(page, 1000);
        await expect.poll(() => scrolledTo(page)).toBeGreaterThan(800);
        await expect.poll(() => searchReachable(page)).toBe(false);
        // The logo row stays, and nothing that depends on the header's height moves
        expect(await logoReachable(page)).toBe(true);
        expect(await headerHeight(page)).toBe(height);
        expect(await cssHeight(page)).toBe(variable);

        // A small scroll up is enough, as for the filters
        await scrollBy(page, -100);
        await expect.poll(() => searchReachable(page)).toBe(true);
        expect(await headerHeight(page)).toBe(height);
        expect(await cssHeight(page)).toBe(variable);

        // And it goes again on the way down
        await scrollBy(page, 300);
        await expect.poll(() => searchReachable(page)).toBe(false);
    });

    test('a search in use stays: focused before the scroll, or brought back by focusing it with the row tucked away', async ({ page }) => {
        await home(page, PHONE);
        await input(page).focus();
        await scrollBy(page, 1000);
        await expect.poll(() => scrolledTo(page)).toBeGreaterThan(800);
        await expect(input(page)).toBeFocused();
        expect(await searchReachable(page)).toBe(true);

        // Leave the search: the row tucks away with the next scroll down
        await input(page).blur();
        await scrollBy(page, 200);
        await expect.poll(() => searchReachable(page)).toBe(false);
        // The tucked row is still in the tab order, and focusing it (Tab, or the on-screen keyboard's "next") shows it again
        await input(page).focus();
        await expect.poll(() => searchReachable(page)).toBe(true);
    });

    test('Calm mode: it appears and disappears without sliding', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
        await home(page, PHONE);
        const duration = () => page.evaluate(() => getComputedStyle(document.querySelector('.app-header')!).transitionDuration);
        expect(await duration()).toMatch(/^(0\.01ms|1e-05s|0s)/);
        await scrollBy(page, 1000);
        await expect.poll(() => searchReachable(page)).toBe(false);
        await scrollBy(page, -100);
        await expect.poll(() => searchReachable(page)).toBe(true);
    });

    test('without Calm mode it slides', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '0'));
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await home(page, PHONE);
        const durations = await page.evaluate(() => getComputedStyle(document.querySelector('.app-header')!).transitionDuration);
        expect(durations).toContain('0.35s');
    });

    test('other pages keep their header whole', async ({ page }) => {
        await page.setViewportSize(PHONE);
        await page.goto('show/9001');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await scrollBy(page, 1000);
        await expect.poll(() => scrolledTo(page)).toBeGreaterThan(0);
        await page.waitForTimeout(600);
        // (This page swaps the bar for a trail in the same cell, but never clips the header)
        expect(await page.evaluate(() => getComputedStyle(document.querySelector('.app-header')!).clipPath)).toBe('inset(0px 0px -844px)');
    });
});

test('on a wider screen the header is unchanged: the search bar stays while scrolling', async ({ page }) => {
    await home(page, { width: 1280, height: 800 });
    await scrollBy(page, 1000);
    await expect.poll(() => scrolledTo(page)).toBeGreaterThan(800);
    await page.waitForTimeout(600);
    expect(await searchReachable(page)).toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.app-header')!).clipPath)).toBe('none');
});
