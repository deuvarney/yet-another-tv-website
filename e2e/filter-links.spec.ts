import { expect, test } from './support/test';

// Filters in the address (#43). Snapshot: Lighthouse Keepers (Drama, Mystery, en, 7.2, 2025), Moonlit Bakery (Comedy, en, 8.1, 2024),
// Silent Harbor (Drama, ko, 6.4, 2023).
const NAMES = /Lighthouse Keepers|Moonlit Bakery|Silent Harbor/;
const shown = async (page: import('@playwright/test').Page) => (await page.locator('.searched-tv-show-list-item').allInnerTexts()).map((text) => text.match(NAMES)?.[0]);

test.describe('home list', () => {
    test('an address with filters opens the list filtered, with the chip lit', async ({ page }) => {
        await page.goto('./?genres=35');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Lighthouse Keepers/ })).toHaveCount(0);
        await expect(page.getByRole('button', { name: /^Genres/ })).toHaveAttribute('data-active', 'true');
    });

    test('choosing filters writes them to the address, and Clear takes them out again', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await page.getByRole('button', { name: 'Genres', exact: true }).click();
        const popover = page.locator('.filter-popover');
        await popover.getByRole('checkbox', { name: 'Drama' }).click();
        await popover.getByRole('button', { name: 'Apply' }).click();
        await expect(page).toHaveURL(/\?genres=18$/);

        // The same address, from scratch, gives the same list
        await page.reload();
        await expect(page.getByRole('link', { name: /Lighthouse Keepers/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toHaveCount(0);

        await page.getByRole('button', { name: /^Genres/ }).click();
        await page.locator('.filter-popover').getByRole('button', { name: 'Clear' }).click();
        await page.locator('.filter-popover').getByRole('button', { name: 'Apply' }).click();
        await expect(page).not.toHaveURL(/genres=/);
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
    });

    test('filters in the address leave the page by a normal Back: the filter changes are not history entries', async ({ page }) => {
        await page.goto('show/9001');
        await page.goto('./?lang=ko');
        await expect(page.getByRole('link', { name: /Silent Harbor/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toHaveCount(0);
        await page.goBack();
        await expect(page).toHaveURL(/show\/9001$/);
    });

    test('values that make no sense are ignored, and tidied out of the address', async ({ page }) => {
        await page.goto('./?genres=abc,999999&lang=korean&country=1');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Silent Harbor/ })).toBeVisible();
        await expect(page).not.toHaveURL(/\?/);
    });

    test('the address means the same in every language of the site', async ({ page }) => {
        await page.goto('./?genres=35');
        await page.getByTestId('language-button').click();
        await page.getByRole('menuitemradio', { name: 'Français' }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Lighthouse Keepers/ })).toHaveCount(0);
        await expect(page).toHaveURL(/genres=35$/);
    });
});

test.describe('search results', () => {
    test('an address with filters opens the results filtered and sorted', async ({ page }) => {
        await page.goto('search?q=e&genres=18&rating=7&sort=newest');
        await expect(page.getByText('1 of 3 shown')).toBeVisible();
        expect(await shown(page)).toEqual(['Lighthouse Keepers']);
        await expect(page.locator('.search-filters').getByRole('button', { name: /^Sort/ })).toHaveAttribute('data-active', 'true');
    });

    test('the choices are written to the address, keeping the search text, and Clear removes them', async ({ page }) => {
        await page.goto('search?q=e');
        await expect(page.getByText('3 shown')).toBeVisible();
        await page.locator('.search-filters').getByRole('button', { name: /^Rating/ }).click();
        await page.getByRole('menuitemradio', { name: '7+', exact: true }).click();
        await expect(page).toHaveURL(/\/search\?q=e&rating=7$/);
        await page.locator('.search-filters').getByRole('button', { name: /^Sort/ }).click();
        await page.getByRole('menuitemradio', { name: 'Highest rated', exact: true }).click();
        await expect(page).toHaveURL(/\/search\?q=e&rating=7&sort=rating$/);

        await page.getByRole('button', { name: 'Clear' }).click();
        await expect(page).toHaveURL(/\/search\?q=e$/);
        await expect(page.getByText('3 shown')).toBeVisible();
    });

    test('a link with a decade and a language opens the matching shows', async ({ page }) => {
        await page.goto('search?q=e&decade=2020s&lang=en');
        await expect(page.getByText('2 of 3 shown')).toBeVisible();
        expect((await shown(page)).sort()).toEqual(['Lighthouse Keepers', 'Moonlit Bakery']);
        await page.goto('search?q=e&lang=ko');
        await expect(page.getByText('1 of 3 shown')).toBeVisible();
        expect(await shown(page)).toEqual(['Silent Harbor']);
    });
});
