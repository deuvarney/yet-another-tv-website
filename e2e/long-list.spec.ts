import type { Page } from '@playwright/test';
import { snapshot } from './support/snapshot';
import { expect, test } from './support/test';

type Json = Record<string, unknown>;
const PAGES = 12;

/** A trending list of PAGES pages of 20 shows each (the made-up snapshot has three) */
async function longList(page: Page) {
    // The snapshot says how many pages it has, and the list stops there
    await page.route('**/demo-data/meta.json', (route) => route.fulfill({ json: { version: 1, generatedAt: '2026-12-01T12:00:00.000Z', showCount: PAGES * 20, popularPages: PAGES, trendingPages: PAGES } }));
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

// Scroll far down a long list, open a show and go back: the cards above the window are never requested (only posters near the window
// load), so they can only "settle" through the 4 s timeout. The reveal order used to wait for every card before the first one, and the
// posters in the window, already loaded, stayed hidden until that timeout. They must be shown at once.
test('going back to a long list far down shows the posters in the window straight away', async ({ page }) => {
    await longList(page);
    await page.goto('./');
    await expect(async () => {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await expect(page.locator('.movie-item')).toHaveCount(PAGES * 20, { timeout: 500 });
    }).toPass({ timeout: 30000 });
    // Well into the list, with many cards above the window
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.55));
    await expect(page.locator('.movie-item[data-ready="true"]:visible img.movie-image').last()).toBeVisible();

    const farAbove = await page.evaluate(() => [...document.querySelectorAll('.movie-item')].filter((card) => card.getBoundingClientRect().bottom < -innerHeight * 4).length);
    expect(farAbove, 'cards far above the window').toBeGreaterThan(40);
    const scrolledTo = await page.evaluate(() => Math.round(scrollY));

    // Open a show that is on screen, then go back. (The click is made in the page: with Playwright's own mouse click the browser did not
    // restore the scroll position on going back, which this test needs.)
    await page.evaluate(() => {
        const inWindow = [...document.querySelectorAll<HTMLElement>('.movie-item-link')].filter((link) => { const box = link.getBoundingClientRect(); return box.top > 100 && box.bottom < innerHeight; });
        inWindow[1].click();
    });
    await expect(page).toHaveURL(/\/show\/\d+/);
    await page.goBack();
    await expect(page).toHaveURL(/\/yet-another-tv-website\/$|\/$/);

    // The window is back where it was, and every card in it has its picture and is revealed well before the 4 s timeout
    const backInPlace = () => page.evaluate((expectedY) => {
        const cards = [...document.querySelectorAll<HTMLElement>('.movie-item')].filter((card) => { const box = card.getBoundingClientRect(); return box.bottom > 0 && box.top < innerHeight; });
        const revealed = cards.filter((card) => card.dataset.ready === 'true' && card.querySelector('img.movie-image')).length;
        return Math.abs(scrollY - expectedY) < 200 && cards.length > 0 && revealed === cards.length;
    }, scrolledTo);
    await expect.poll(backInPlace, { timeout: 1500, message: 'posters in the window shown after going back' }).toBe(true);
});
