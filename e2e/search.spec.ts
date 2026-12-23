import { expect, test } from './support/test';

test.describe('search', () => {
    test('typing shows matching shows to jump to', async ({ page }) => {
        await page.goto('./');
        await page.getByLabel('Search for a tv show').fill('moon');
        await page.getByRole('link', { name: /Moonlit Bakery.*night-shift bakery/ }).click();
        await expect(page).toHaveURL(/\/show\/9002$/);
        await expect(page.getByRole('heading', { name: 'Moonlit Bakery' })).toBeVisible();
    });

    test('Enter opens the full results page, and the address can be shared', async ({ page }) => {
        await page.goto('./');
        await page.getByLabel('Search for a tv show').fill('harbor');
        await page.getByLabel('Search for a tv show').press('Enter');
        await expect(page).toHaveURL(/\/search\?q=harbor$/);
        await expect(page.getByText('Results for: "harbor"')).toBeVisible();
        await expect(page.getByText('Demo search only covers a few hundred popular shows')).toBeVisible();
        await expect(page.getByText('A fishing town keeps a promise')).toBeVisible();

        // Opening the same address from scratch (a shared link) gives the same results
        await page.goto('search?q=harbor');
        await expect(page.getByText('A fishing town keeps a promise')).toBeVisible();
    });
});
