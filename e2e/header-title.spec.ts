import fs from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/test';

// On the show, season and episode pages the header names the page, in place of the search bar, once the page's own title has
// scrolled out of view (src/uiComponents/HeaderTrail). Both sit in one grid cell, so the header never changes height.

const messages = (code: string): Record<string, string> => JSON.parse(fs.readFileSync(new URL(`../src/i18n/messages/${code}.json`, import.meta.url), 'utf8'));
const fill = (text: string, number: number) => text.replace('{number}', String(number));

const trailOf = (page: Page, name = 'Where you are') => page.getByRole('navigation', { name });
// Out of the tab order and hidden from assistive technology (`inert`) while the page's own title is in view
const expectNoTrail = (page: Page) => expect(page.locator('.app-header-trail')).toHaveAttribute('inert', '');
// A real mouse click at the middle of the element. Playwright's own click() scrolls a sticky element "into view" by its place in the
// page, which throws the page back to the top and so undoes what the test is checking.
const tap = async (page: Page, target: Locator) => {
    const box = (await target.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const searchCell = (page: Page) => page.locator('.app-header-slot-search');
const searchInput = (page: Page) => page.locator('.app-header-slot-search input[type=search]');
const scrollDown = (page: Page) => page.evaluate(() => window.scrollTo(0, 1000));
const scrollUp = (page: Page) => page.evaluate(() => window.scrollTo(0, 0));
const headerHeight = async (page: Page) => (await page.locator('.app-header').boundingBox())!.height;

const PAGES = [
    { name: 'show', path: 'show/9001', parts: ['The Lighthouse Keepers'] },
    { name: 'season', path: 'show/9001/season/2', parts: ['The Lighthouse Keepers', 'Season 2'] },
    { name: 'episode', path: 'show/9001/season/2/episode/1', parts: ['The Lighthouse Keepers', 'Season 2', 'The Lighthouse Keepers: S2E1'] },
];

for (const { name, path, parts } of PAGES) {
    test.describe(`header title on the ${name} page`, () => {
        test('names the page in place of the search bar when you scroll down, and gives the bar back on the way up', async ({ page }) => {
            await page.goto(path);
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            const before = await headerHeight(page);

            // At the top the page's own title is in view, so the header offers search only
            await expectNoTrail(page);
            await expect(searchCell(page)).toHaveCSS('opacity', '1');

            await scrollDown(page);
            const trail = trailOf(page);
            await expect(trail).toBeVisible();
            await expect(trail).toHaveCSS('opacity', '1');
            await expect(searchCell(page)).toHaveCSS('opacity', '0');
            for (const part of parts) { await expect(trail.getByText(part, { exact: true })).toBeVisible(); }
            expect(await headerHeight(page)).toBe(before);

            await scrollUp(page);
            await expectNoTrail(page);
            await expect(searchCell(page)).toHaveCSS('opacity', '1');
            expect(await headerHeight(page)).toBe(before);
        });

        test('keeps the page\'s one heading, and the header text is not a heading', async ({ page }) => {
            await page.goto(path);
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await scrollDown(page);
            await expect(trailOf(page)).toBeVisible();
            await expect(page.locator('h1')).toHaveCount(1);
            await expect(page.locator('.app-header').getByRole('heading')).toHaveCount(0);
            // The name stays whole for assistive technology, whatever is cut off on screen
            await expect(trailOf(page).getByRole('listitem').last()).toHaveText(parts[parts.length - 1]);
        });

        test('search stays one tap away, and the bar is not swapped out while in use', async ({ page }) => {
            await page.goto(path);
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await scrollDown(page);
            await expect(trailOf(page)).toHaveCSS('opacity', '1');

            await tap(page, trailOf(page).getByRole('button', { name: 'Search', exact: true }));
            await expect(searchInput(page)).toBeFocused();
            await expect(searchCell(page)).toHaveCSS('opacity', '1');
            await expect(trailOf(page)).toHaveCSS('opacity', '0');

            // Typing keeps it, even with the results open and the page scrolled
            await searchInput(page).fill('moon');
            await expect(page.getByRole('link', { name: /Moonlit Bakery.*night-shift bakery/ })).toBeVisible();
            await scrollUp(page);
            await scrollDown(page);
            await expect(searchCell(page)).toHaveCSS('opacity', '1');

            // Leaving it gives the page name back
            await page.keyboard.press('Escape');
            await expect(page.getByRole('link', { name: /Moonlit Bakery.*night-shift bakery/ })).toBeHidden();
            // Closing the results hands focus back to the input a moment later (SearchContainer)
            await expect(searchInput(page)).toBeFocused();
            await page.locator('.app-header-logo').focus();
            await expect(trailOf(page)).toHaveCSS('opacity', '1');
            await expect(searchCell(page)).toHaveCSS('opacity', '0');
        });

        test('focusing the search box by keyboard brings the bar back', async ({ page }) => {
            await page.goto(path);
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await scrollDown(page);
            await expect(trailOf(page)).toHaveCSS('opacity', '1');
            await searchInput(page).focus();
            await expect(searchCell(page)).toHaveCSS('opacity', '1');
            await expect(trailOf(page)).toHaveCSS('opacity', '0');
        });
    });
}

test.describe('what the parts of the trail do', () => {
    test('the show name on the show page scrolls to the top', async ({ page }) => {
        await page.goto('show/9001');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await scrollDown(page);
        await tap(page, trailOf(page).getByRole('button', { name: 'The Lighthouse Keepers' }));
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        await expect(page).toHaveURL(/show\/9001$/);
    });

    test('the show and the season go up a level on an episode page', async ({ page }) => {
        await page.goto('show/9001/season/2/episode/1');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await scrollDown(page);
        await tap(page, trailOf(page).getByRole('link', { name: 'Season 2' }));
        await expect(page).toHaveURL(/show\/9001\/season\/2$/);
        await expect(page.getByRole('heading', { level: 1, name: 'Season 2' })).toBeVisible();
        await scrollDown(page);
        await tap(page, trailOf(page).getByRole('link', { name: 'The Lighthouse Keepers' }));
        await expect(page).toHaveURL(/show\/9001$/);
        await expectNoTrail(page);
    });

    test('the season page ends the trail with the season, not a link to itself', async ({ page }) => {
        await page.goto('show/9001/season/2');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await scrollDown(page);
        const trail = trailOf(page);
        await expect(trail.getByRole('link')).toHaveCount(1);
        await expect(trail.getByRole('button', { name: 'Season 2' })).toHaveAttribute('aria-current', 'page');
    });

    test('moving to another episode keeps the header as it is', async ({ page }) => {
        await page.goto('show/9001/season/2/episode/1');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await scrollDown(page);
        await expect(trailOf(page)).toBeVisible();
        await page.getByRole('link', { name: /Next/ }).first().click();
        await expect(page).toHaveURL(/episode\/2$/);
        await expect(trailOf(page).getByText('The Lighthouse Keepers: S2E2')).toBeVisible();
    });

    test('long names are cut with an ellipsis', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 800 });
        await page.goto('show/9001/season/2/episode/1');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await scrollDown(page);
        const current = trailOf(page).getByRole('button', { name: 'The Lighthouse Keepers: S2E1' });
        await expect(current).toBeVisible();
        expect(await current.evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis');
        expect(await current.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    });
});

test.describe('in other languages', () => {
    const german = messages('de');

    test('shows TMDB\'s generic season and episode names in the visitor\'s language', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('language', 'de'));
        await page.goto('show/9002/season/1/episode/2');
        await expect(page.getByRole('heading', { level: 1, name: fill(german['episode.number'], 2) })).toBeVisible();
        await scrollDown(page);
        const trail = trailOf(page, german['header.trailLabel']);
        await expect(trail).toBeVisible();
        await expect(trail.getByText(fill(german['season.number'], 1), { exact: true })).toBeVisible();
        await expect(trail.getByText(fill(german['episode.number'], 2), { exact: true })).toBeVisible();
        await expect(trail.getByText('Season 1')).toHaveCount(0);
        await expect(trail.getByText('Episode 2')).toHaveCount(0);
        await expect(trail.getByRole('button', { name: german['header.search'], exact: true })).toBeVisible();
    });

    test('and is mirrored in Arabic', async ({ page }) => {
        const arabic = messages('ar');
        await page.addInitScript(() => localStorage.setItem('language', 'ar'));
        await page.goto('show/9001/season/2');
        await expect(page.locator('h1')).toBeVisible();
        await scrollDown(page);
        const trail = trailOf(page, arabic['header.trailLabel']);
        await expect(trail).toBeVisible();
        await expect(trail.getByText(fill(arabic['season.number'], 2), { exact: true })).toBeVisible();
        // The show comes first, so it sits at the right edge
        const [show, season, search] = await Promise.all([
            trail.getByRole('link').boundingBox(),
            trail.getByRole('button').first().boundingBox(),
            trail.getByRole('button', { name: arabic['header.search'], exact: true }).boundingBox(),
        ]);
        expect(show!.x).toBeGreaterThan(season!.x);
        expect(search!.x).toBeLessThan(season!.x);
    });
});

test.describe('Calm mode', () => {
    test('swaps without moving', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
        await page.goto('show/9001');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await scrollDown(page);
        await expect(trailOf(page)).toHaveCSS('opacity', '1');
        for (const element of [trailOf(page), searchCell(page)]) {
            expect(await element.evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(0.001);
        }
    });
});
