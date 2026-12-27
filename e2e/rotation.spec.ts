import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

// Issue #98: turning a phone to landscape and back left the desktop layout on screen. The layout is picked in JavaScript
// (useScreenWidth), which used to read window.innerWidth after a 500 ms debounce. These tests turn the screen and give the
// page only a moment to follow, so a delayed or stale answer fails.
const PORTRAIT = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };
const QUICK = { timeout: 250 };

async function turn(page: Page, viewport: { width: number; height: number }) {
    await page.setViewportSize(viewport);
}

test.describe('turning the screen', () => {
    test('the show page follows each turn straight away', async ({ page }) => {
        await page.setViewportSize(PORTRAIT);
        await page.goto('show/9001');
        await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible();
        // Phone layout: the seasons are a menu behind a button, there is no sidebar link
        await expect(page.getByRole('button', { name: 'Seasons' })).toBeVisible();
        await expect(page.getByRole('link', { name: /Season 1/ })).toHaveCount(0);

        await turn(page, LANDSCAPE);
        await expect(page.getByRole('link', { name: /Season 1/ })).toBeVisible(QUICK);
        await expect(page.getByRole('button', { name: 'Seasons' })).toHaveCount(0, QUICK);

        await turn(page, PORTRAIT);
        await expect(page.getByRole('button', { name: 'Seasons' })).toBeVisible(QUICK);
        await expect(page.getByRole('link', { name: /Season 1/ })).toHaveCount(0, QUICK);
    });

    test('the season page follows each turn straight away', async ({ page }) => {
        await page.setViewportSize(PORTRAIT);
        await page.goto('show/9001/season/1');
        await expect(page.getByText('About this season')).toBeVisible();
        // Phone layout: the episodes are a menu behind a button; the wide layout has them in a sidebar instead
        const episodesMenu = page.getByRole('button', { name: 'Episodes' });
        await expect(episodesMenu).toBeVisible();

        await turn(page, LANDSCAPE);
        await expect(episodesMenu).toHaveCount(0, QUICK);

        await turn(page, PORTRAIT);
        await expect(episodesMenu).toBeVisible(QUICK);
    });
});
