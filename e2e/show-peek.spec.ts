import type { Page } from '@playwright/test';
import { snapshot } from './support/snapshot';
import { expect, test } from './support/test';

type Json = Record<string, unknown>;

// Twelve shows so there is a card at the right edge of the grid (the made-up snapshot has three)
async function twelveShows(page: Page) {
    const base = (snapshot()['trending/1.json'] as { results: Json[] }).results[0];
    const results = Array.from({ length: 12 }, (_, index) => ({ ...base, id: 8000 + index, name: `Peek show ${index + 1}`, overview: `About peek show ${index + 1}.`, poster_path: `/p${index}.jpg`, backdrop_path: `/b${index}.jpg` }));
    const body = { page: 1, total_pages: 1, total_results: 12, results };
    await page.route('**/demo-data/trending/1.json', (route) => route.fulfill({ json: body }));
}

const box = async (locator: ReturnType<Page['locator']>) => (await locator.boundingBox())!;

test.describe('a poster opens into a wider panel when the pointer rests on it', () => {
    test.skip(({ isMobile }) => isMobile, 'needs a mouse: touch has no hover');

    test('after a pause it covers three posters, with the backdrop and more about the show, and it goes when the pointer leaves', async ({ page }) => {
        await twelveShows(page);
        await page.goto('./');
        const card = page.locator('.movie-item-link').nth(1);
        await expect(card).toBeVisible();
        const cardBox = await box(card);
        await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2);

        await page.clock.runFor(1000);
        await expect(page.getByTestId('show-peek')).toHaveCount(0); // not yet: a pointer passing over posters opens nothing
        await page.clock.runFor(700);
        const peek = page.getByTestId('show-peek');
        await expect(peek).toBeVisible();
        await expect(peek).toContainText('Peek show 2');
        await expect(peek).toContainText('About peek show 2.');
        await expect(peek).toHaveAttribute('aria-hidden', 'true'); // an extra for the mouse; the poster itself is still the link
        await expect(peek).toHaveCSS('background-image', /\/t\/p\/w780\/b1\.jpg/);

        const peekBox = await box(peek);
        expect(peekBox.width).toBeGreaterThan(cardBox.width * 2.8);
        expect(peekBox.x).toBeLessThanOrEqual(cardBox.x + 1);
        expect(peekBox.x + peekBox.width).toBeGreaterThanOrEqual(cardBox.x + cardBox.width - 1);
        expect(Math.round(peekBox.height)).toBe(Math.round(cardBox.height));

        await page.mouse.move(5, 5);
        await expect(peek).toHaveCount(0);
    });

    test('a poster at the right edge opens leftwards and stays inside the grid', async ({ page }) => {
        await twelveShows(page);
        await page.goto('./');
        const grid = await box(page.locator('.popular-tv-shows'));
        const columns = await page.locator('.popular-tv-shows').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
        const last = page.locator('.movie-item-link').nth(columns - 1);
        const lastBox = await box(last);
        await page.mouse.move(lastBox.x + lastBox.width / 2, lastBox.y + lastBox.height / 2);
        await page.clock.runFor(1700);
        const peek = await box(page.getByTestId('show-peek'));
        expect(peek.x).toBeLessThan(lastBox.x);
        expect(peek.x + peek.width).toBeLessThanOrEqual(grid.x + grid.width + 1);
        expect(peek.x + peek.width).toBeGreaterThanOrEqual(lastBox.x + lastBox.width - 1);
    });

    test('clicking the panel opens the show; Escape closes it', async ({ page }) => {
        await twelveShows(page);
        await page.goto('./');
        const card = page.locator('.movie-item-link').first();
        const cardBox = await box(card);
        await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2);
        await page.clock.runFor(1700);
        await expect(page.getByTestId('show-peek')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('show-peek')).toHaveCount(0);

        await page.mouse.move(5, 5);
        await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2);
        await page.clock.runFor(1700);
        await page.getByTestId('show-peek').click();
        await expect(page).toHaveURL(/\/show\/8000$/);
    });
});
