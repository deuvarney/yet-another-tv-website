import { expect, PIXEL, test } from './support/test';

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

    test('trailers are opt-in, the choice is remembered, and turning it on shows them', async ({ page }) => {
        await page.route(/i\.ytimg\.com/, (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }));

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
