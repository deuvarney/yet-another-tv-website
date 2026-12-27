import { expect, test } from './support/test';

// TMDB names every crew job in English whatever language is asked for, so the site translates the ones it shows (src/utils/credits.ts).
// The invented snapshot lists Ben Okafor as a Director: he is in the "Key crew" row, which shows each person's job.

const crewCard = (page: import('@playwright/test').Page) => page.locator('.PeopleList-createdBy').filter({ hasText: 'Ben Okafor' });

test.describe('crew job titles', () => {
    test('are shown in the visitor\'s language', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('language', 'de'));
        await page.goto('show/9001');
        await expect(crewCard(page).getByText('Regie', { exact: true })).toBeVisible();
        await expect(crewCard(page).getByText('Director', { exact: true })).toHaveCount(0);
    });

    test('stay as TMDB writes them in English', async ({ page }) => {
        await page.goto('show/9001');
        await expect(crewCard(page).getByText('Director', { exact: true })).toBeVisible();
    });
});
