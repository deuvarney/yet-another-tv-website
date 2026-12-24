import type { Page } from '@playwright/test';
import { snapshot } from './support/snapshot';
import { expect, test } from './support/test';

type Json = Record<string, unknown>;
const PAGES = 12;

/** A trending list of PAGES pages of 20 shows each (the made-up snapshot has three) */
async function longList(page: Page) {
    const base = (snapshot()['trending/1.json'] as { results: Json[] }).results[0];
    await page.route('**/demo-data/trending/*.json', (route) => {
        const number = Number(route.request().url().match(/trending\/(\d+)\.json/)![1]);
        if (number > PAGES) { return route.fulfill({ status: 404, body: 'not in the demo' }); }
        const results = Array.from({ length: 20 }, (_, index) => {
            const id = 10000 + number * 100 + index;
            return { ...base, id, name: `Long list show ${id}`, poster_path: `/poster${id}.jpg`, backdrop_path: `/backdrop${id}.jpg` };
        });
        return route.fulfill({ json: { page: number, total_pages: PAGES, total_results: PAGES * 20, results } });
    });
}

const posters = (page: Page) => page.locator('img.movie-image').count();

test('a long list keeps only the posters near the window, and brings them back when you return', async ({ page }) => {
    await longList(page);
    await page.goto('./');
    // Scroll to the end of the list, page after page
    await expect(async () => {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await expect(page.locator('.movie-item')).toHaveCount(PAGES * 20, { timeout: 500 });
    }).toPass({ timeout: 30000 });

    const total = await page.locator('.movie-item').count();
    await expect.poll(() => posters(page)).toBeLessThan(total / 2);
    // The window itself still has its posters
    const visible = await page.locator('.movie-item').evaluateAll((cards) => cards.filter((card) => { const box = card.getBoundingClientRect(); return box.bottom > 0 && box.top < innerHeight; }).length);
    expect(visible).toBeGreaterThan(0);
    await expect(page.locator('.movie-item:visible img.movie-image').last()).toBeVisible();

    // Back at the top the first posters are there again
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.movie-item').first().locator('img.movie-image')).toBeVisible();
    expect(await posters(page)).toBeLessThan(total / 2);
});
