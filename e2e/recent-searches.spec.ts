import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

// Recent searches (#91): kept in localStorage, offered while the search field is empty
const FIELD = 'Search for a tv show';

async function search(page: import('@playwright/test').Page, text: string) {
    await page.goto('./');
    await page.getByLabel(FIELD).fill(text);
    await page.getByLabel(FIELD).press('Enter');
    await expect(page).toHaveURL(new RegExp(`/search\\?q=${text}$`));
}

test.describe('recent searches', () => {
    test('a search is remembered, newest first, and survives a reload', async ({ page }) => {
        await search(page, 'harbor');
        await search(page, 'moon');
        await page.goto('./');
        await page.getByLabel(FIELD).click();

        const panel = page.getByRole('region', { name: 'Recent searches' });
        await expect(panel.locator('.recent-search-choose')).toHaveText(['moon', 'harbor']);
        await expectNoViolations(page);

        await page.reload();
        await page.getByLabel(FIELD).click();
        await expect(page.getByRole('region', { name: 'Recent searches' }).locator('.recent-search-choose')).toHaveText(['moon', 'harbor']);
    });

    test('searching the same text again moves it to the top instead of listing it twice', async ({ page }) => {
        await search(page, 'harbor');
        await search(page, 'moon');
        await search(page, 'harbor');
        await page.goto('./');
        await page.getByLabel(FIELD).click();
        await expect(page.getByRole('region', { name: 'Recent searches' }).locator('.recent-search-choose')).toHaveText(['harbor', 'moon']);
    });

    test('choosing one runs the search', async ({ page }) => {
        await search(page, 'harbor');
        await page.goto('./');
        await page.getByLabel(FIELD).click();
        await page.getByRole('button', { name: 'Search for harbor' }).click();
        await expect(page).toHaveURL(/\/search\?q=harbor$/);
        await expect(page.getByText('A fishing town keeps a promise')).toBeVisible();
    });

    test('one can be removed with its button or the Delete key, and all can be cleared', async ({ page }) => {
        for (const text of ['harbor', 'moon', 'light']) { await search(page, text); }
        await page.goto('./');
        await page.getByLabel(FIELD).click();
        const choices = page.getByRole('region', { name: 'Recent searches' }).locator('.recent-search-choose');
        await expect(choices).toHaveText(['light', 'moon', 'harbor']);

        await page.getByRole('button', { name: 'Remove light from recent searches' }).click();
        await expect(choices).toHaveText(['moon', 'harbor']);

        // The arrow keys move through the list, Delete removes the entry that has focus, and focus stays in the list
        await page.getByLabel(FIELD).press('ArrowDown');
        await expect(page.getByRole('button', { name: 'Search for moon' })).toBeFocused();
        await page.keyboard.press('Delete');
        await expect(choices).toHaveText(['harbor']);
        await expect(page.getByRole('button', { name: 'Search for harbor' })).toBeFocused();

        await page.getByRole('button', { name: 'Clear all' }).click();
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('recentSearches') ?? '{}').items)).toEqual([]);
        await page.reload();
        await page.getByLabel(FIELD).click();
        await expect(page.getByRole('region', { name: 'Recent searches' })).toHaveCount(0);
    });

    test('turning it off in Settings deletes what was saved and saves nothing more', async ({ page }) => {
        await search(page, 'harbor');
        await page.goto('./');
        await page.getByRole('button', { name: 'Open Settings' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('switch', { name: 'Remember my searches' }).click();
        await page.keyboard.press('Escape');
        expect(await page.evaluate(() => [localStorage.getItem('recentSearchesEnabled'), JSON.parse(localStorage.getItem('recentSearches') ?? '{}').items])).toEqual(['0', []]);

        await search(page, 'moon');
        await page.goto('./');
        await page.getByLabel(FIELD).click();
        await expect(page.getByRole('region', { name: 'Recent searches' })).toHaveCount(0);
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('recentSearches') ?? '{}').items)).toEqual([]);
    });

    test('clicking anywhere else closes the list, and it stays closed (#154)', async ({ page }) => {
        await search(page, 'harbor');
        await page.goto('./');
        await page.getByLabel(FIELD).click();
        const panel = page.getByRole('region', { name: 'Recent searches' });
        await expect(panel).toBeVisible();

        // Focus used to be handed back to the field, which opened the list again a moment later
        await page.mouse.click(5, 400);
        await page.waitForTimeout(700);
        await expect(panel).toHaveCount(0);

        // Clicking the field opens it again
        await page.getByLabel(FIELD).click();
        await expect(panel).toBeVisible();
    });

    test('going home empties the search field (#153)', async ({ page }) => {
        await search(page, 'harbor');
        await expect(page.getByLabel(FIELD)).toHaveValue('harbor');

        await page.getByRole('link', { name: 'Home' }).click();
        await expect(page).toHaveURL(/\/yet-another-tv-website\/?$/);
        await expect(page.getByLabel(FIELD)).toHaveValue('');

        // Nothing from the old search is offered: the field is empty, so the recent searches are
        await page.getByLabel(FIELD).click();
        await expect(page.getByRole('region', { name: 'Recent searches' })).toBeVisible();
        await expect(page.locator('.searched-tv-show-list-item')).toHaveCount(0);
    });

    test('old or broken stored data is ignored and never breaks the page', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('recentSearches', '{"v":9,"items":["x"]}'));
        await page.goto('./');
        await page.getByLabel(FIELD).click();
        await expect(page.getByRole('region', { name: 'Recent searches' })).toHaveCount(0);
        await page.evaluate(() => localStorage.setItem('recentSearches', 'not json {'));
        await page.reload();
        await page.getByLabel(FIELD).click();
        await expect(page.getByRole('region', { name: 'Recent searches' })).toHaveCount(0);
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
    });
});
