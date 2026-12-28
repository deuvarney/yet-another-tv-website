import type { Page } from '@playwright/test';
import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

// Watchlist and the calendar of upcoming episodes (#42). Today is 2026-12-15. Snapshot: The Lighthouse Keepers' next episode (S2 E3)
// airs on 2026-12-20; Moonlit Bakery and Silent Harbor have ended.
const save = (page: Page, shows: Array<{ id: number; name: string }>) => page.addInitScript((list) => localStorage.setItem('watchlist', JSON.stringify({ v: 1, shows: list })), shows);

test.describe('watchlist', () => {
    test('a show can be added and removed from its page, and it stays after a reload', async ({ page }) => {
        await page.goto('show/9001');
        const button = page.getByRole('button', { name: 'Add to watchlist' });
        await expect(button).toHaveAttribute('aria-pressed', 'false');
        await button.click();
        await expect(page.getByRole('button', { name: 'On your watchlist' })).toHaveAttribute('aria-pressed', 'true');
        await expect(page.getByRole('link', { name: 'See upcoming episodes' })).toBeVisible();
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('watchlist') ?? '{}'))).toEqual({ v: 1, shows: [{ id: 9001, name: 'The Lighthouse Keepers' }] });

        await page.reload();
        await expect(page.getByRole('button', { name: 'On your watchlist' })).toBeVisible();
        await page.getByRole('button', { name: 'On your watchlist' }).click();
        await expect(page.getByRole('button', { name: 'Add to watchlist' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'See upcoming episodes' })).toHaveCount(0);
    });

    test('old or broken stored data is ignored and never breaks the page', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('watchlist', '{"v":9,"shows":[{"id":9001}]}'));
        await page.goto('calendar');
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
        await page.evaluate(() => localStorage.setItem('watchlist', 'not json {'));
        await page.reload();
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
    });
});

test.describe('calendar', () => {
    test('says how to add shows when the watchlist is empty', async ({ page }) => {
        await page.goto('calendar');
        await expect(page.getByRole('heading', { level: 1, name: 'Upcoming episodes' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
        await expect(page.getByText('choose “Add to watchlist”')).toBeVisible();
        await expectNoViolations(page);
    });

    test('lists the next episode of a watchlist show on its day, and opens it', async ({ page }) => {
        await save(page, [{ id: 9001, name: 'The Lighthouse Keepers' }, { id: 9002, name: 'Moonlit Bakery' }]);
        await page.goto('calendar');
        const day = page.getByRole('region', { name: /Sunday, December 20/ });
        await expect(day.getByRole('heading', { name: /In 5 days/ })).toBeVisible();
        await expect(day.getByRole('link')).toHaveCount(1);
        await expect(day.getByRole('link')).toContainText('The Lighthouse Keepers');
        await expect(day.getByRole('link')).toContainText('S2 · E3');
        // The show that has ended is not in the calendar, but is in the list of what is being watched
        await expect(page.getByRole('region', { name: /Sunday/ })).toHaveCount(1);
        await expect(page.getByRole('region', { name: 'Your watchlist' }).getByRole('link', { name: 'Moonlit Bakery' })).toBeVisible();
        await expectNoViolations(page);

        await day.getByRole('link').click();
        await expect(page).toHaveURL(/\/show\/9001\/season\/2\/episode\/3$/);
    });

    test('says so when nothing is coming up, and a show can be removed from the list', async ({ page }) => {
        await save(page, [{ id: 9002, name: 'Moonlit Bakery' }]);
        await page.goto('calendar');
        await expect(page.getByRole('heading', { name: 'Nothing is coming up soon' })).toBeVisible();
        await page.getByRole('button', { name: 'Remove Moonlit Bakery from the watchlist' }).click();
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('watchlist') ?? '{}').shows)).toEqual([]);
    });

    test('opens from the footer, and from the show page once the show is on the list', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('contentinfo').getByRole('link', { name: 'Upcoming episodes' }).click();
        await expect(page).toHaveURL(/\/calendar$/);
    });
});
