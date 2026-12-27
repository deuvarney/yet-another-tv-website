import { expect, test } from './support/test';

test.describe('settings', () => {
    test('the demo banner and the header both lead to the API key form', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('button', { name: 'Use your own key' }).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByPlaceholder('Paste your TMDB API key')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();

        await page.getByRole('button', { name: 'Open Settings' }).click();
        await expect(dialog.getByRole('heading', { name: 'TMDB API Key' })).toBeVisible();
    });

    test('an empty key cannot be saved', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('button', { name: 'Open Settings' }).click();
        await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible();
        await page.getByRole('button', { name: 'Submit' }).click();
        // Still on the demo: nothing was saved
        expect(await page.evaluate(() => localStorage.getItem('tmdbApiKey'))).toBeFalsy();
        await expect(page.getByRole('dialog')).toBeVisible();
    });

    test('the home filters are on for a first-time visitor, and the page does not scroll sideways because of them', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        for (const name of ['Country', 'Language', 'Genres']) {
            await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test('a visitor who turned the home filters off keeps them off, and the setting is not labelled Experimental', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('isHomeFiltersEnabled', '0'));
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Country', exact: true })).toHaveCount(0);

        await page.getByRole('button', { name: 'Open Settings' }).click();
        const dialog = page.getByRole('dialog');
        const filters = dialog.getByRole('switch', { name: /Home filters/ });
        await expect(filters).not.toBeChecked();
        // The Home filters row has no Experimental pill (the episode ratings row still has one)
        await expect(dialog.locator('.settings-row').filter({ has: filters }).getByText('Experimental')).toHaveCount(0);
        await expect(dialog.getByText('Still in development')).toHaveCount(0);

        await filters.click();
        await expect(filters).toBeChecked();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Country', exact: true })).toBeVisible();
        expect(await page.evaluate(() => localStorage.getItem('isHomeFiltersEnabled'))).toBe('1');
    });

    test('trailers are opt-in, the choice is remembered, and turning it on shows them', async ({ page }) => {
        await page.goto('show/9001/season/1');
        await expect(page.getByText('Trailers and clips are turned off')).toBeVisible();

        await page.getByRole('button', { name: 'Open Settings' }).click();
        const trailers = page.getByRole('switch', { name: /Trailers & videos/ });
        await expect(trailers).not.toBeChecked();
        await trailers.click();
        await expect(trailers).toBeChecked();
        await page.keyboard.press('Escape');

        await expect(page.getByText('Official Trailer')).toBeVisible();
        await expect(page.getByText('Trailers and clips are turned off')).toHaveCount(0);

        await page.reload();
        await page.getByRole('button', { name: 'Open Settings' }).click();
        await expect(page.getByRole('switch', { name: /Trailers & videos/ })).toBeChecked();
    });
});
