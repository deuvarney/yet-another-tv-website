import fs from 'node:fs';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './support/axe';
import { expect, test } from './support/test';

// The season list is in three places (the show page's sidebar and phone menu, the season page's "Seasons" menu) and they show the same
// things: rating, and an "Airing now" / "Upcoming" pill. In the fictional snapshot, The Lighthouse Keepers has season 1 (over), season 2
// (airing: the next episode is in it) and season 3 (announced, starts in 2027).

const messages = (code: string): Record<string, string> => JSON.parse(fs.readFileSync(new URL(`../src/i18n/messages/${code}.json`, import.meta.url), 'utf8'));
const en = messages('en');
const de = messages('de');

async function openSeasonMenu(page: Page, name: string) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('menu')).toBeVisible();
}

const item = (page: Page, name: RegExp) => page.getByRole('menuitem', { name });

test.describe('the season menu on the season page', () => {
    test('shows the rating, and marks the airing and the upcoming season', async ({ page }) => {
        await page.goto('show/9001/season/1');
        await expect(page.getByRole('heading', { level: 1, name: 'Season 1' })).toBeVisible();
        await openSeasonMenu(page, en['trail.seasons']);

        const one = item(page, /Season 1/);
        const two = item(page, /Season 2/);
        const three = item(page, /Season 3/);
        await expect(page.getByRole('menuitem')).toHaveCount(3);

        // Name, episodes · year · rating, and the pill: all of it is in the link's name
        await expect(one).toHaveText(/Season 14 episodes · 2025 · ★ 8\.0$/);
        await expect(two).toContainText('3 episodes · 2026 · ★ 8.0');
        await expect(two).toContainText(en['season.airingNow']);
        await expect(three).toContainText('5 episodes · 2027 · ★ 8.0');
        await expect(three).toContainText(en['season.upcoming']);
        await expect(one.locator('.season-badge')).toHaveCount(0);

        // The style hooks, and the current season keeps its mark
        await expect(one).not.toHaveAttribute('data-state', /.+/);
        await expect(two).toHaveAttribute('data-state', 'airing');
        await expect(three).toHaveAttribute('data-state', 'upcoming');
        await expect(one).toHaveAttribute('aria-current', 'page');
        await expect(one.locator('svg')).toBeVisible();

        // The announced season looks different (a striped fill), the others have a plain one
        const fill = (locator: ReturnType<typeof item>) => locator.evaluate((el) => getComputedStyle(el).backgroundImage);
        expect(await fill(three)).toContain('repeating-linear-gradient');
        expect(await fill(two)).toBe('none');

        // Colour contrast of the open menu (the rest of the page is hidden from assistive technology while it is open, so scan the menu only)
        await settled(page);
        const { violations } = await new AxeBuilder({ page }).include('.hero-menu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });

    test('keeps the upcoming look on the current season, which is marked as current', async ({ page }) => {
        await page.goto('show/9001/season/3');
        await expect(page.getByRole('heading', { level: 1, name: 'Season 3' })).toBeVisible();
        await openSeasonMenu(page, en['trail.seasons']);
        const three = item(page, /Season 3/);
        await expect(three).toHaveAttribute('data-state', 'upcoming');
        await expect(three).toHaveAttribute('aria-current', 'page');
        await expect(three).toContainText(en['season.upcoming']);
    });

    test('shows no badge on a season with episodes and a rating but no air date', async ({ page }) => {
        // Silent Harbor season 2 aired, but TMDB has no date for it: it must not be called "Upcoming"
        await page.goto('show/9003/season/1');
        await expect(page.getByRole('heading', { level: 1, name: 'Season 1' })).toBeVisible();
        await openSeasonMenu(page, en['trail.seasons']);
        await expect(page.getByRole('menuitem')).toHaveCount(3);
        const two = item(page, /Season 2/);
        await expect(two).toContainText('3 episodes · ★ 8.0');
        await expect(two).not.toContainText(en['season.upcoming']);
        await expect(two.locator('.season-badge')).toHaveCount(0);
        await expect(two).not.toHaveAttribute('data-state', /.+/);
    });

    test('never calls Specials "Upcoming", though it has no date and no rating', async ({ page }) => {
        await page.goto('show/9003/season/1');
        await expect(page.getByRole('heading', { level: 1, name: 'Season 1' })).toBeVisible();
        await openSeasonMenu(page, en['trail.seasons']);
        const specials = item(page, /Specials/);
        await expect(specials).toBeVisible();
        await expect(specials).not.toContainText(en['season.upcoming']);
        await expect(specials.locator('.season-badge')).toHaveCount(0);
        await expect(specials).not.toHaveAttribute('data-state', /.+/);
    });

    test('is in the site language', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('language', 'de'));
        await page.goto('show/9001/season/1');
        await openSeasonMenu(page, de['trail.seasons']);
        await expect(item(page, /Staffel 2/)).toContainText(de['season.airingNow']);
        await expect(item(page, /Staffel 3/)).toContainText(de['season.upcoming']);
        await expect(item(page, /Staffel 3/)).toHaveAttribute('data-state', 'upcoming');
        await expect(item(page, /Staffel 3/)).toContainText('★');
    });
});

test.describe('the season menu on the show page (phones)', () => {
    test('is the same list', async ({ page }) => {
        test.skip(test.info().project.name !== 'mobile', 'Wide screens show the seasons as a sidebar');
        await page.goto('show/9001');
        await expect(page.getByRole('heading', { level: 1, name: 'The Lighthouse Keepers' })).toBeVisible();
        await openSeasonMenu(page, en['trail.seasons']);
        await expect(item(page, /Season 1/)).toContainText('★ 8.0');
        await expect(item(page, /Season 2/)).toHaveAttribute('data-state', 'airing');
        await expect(item(page, /Season 2/)).toContainText(en['season.airingNow']);
        await expect(item(page, /Season 3/)).toHaveAttribute('data-state', 'upcoming');
        await expect(item(page, /Season 3/)).toContainText(en['season.upcoming']);
    });

    test('shows no badge on an undated season that has episodes and a rating', async ({ page }) => {
        test.skip(test.info().project.name !== 'mobile', 'Wide screens show the seasons as a sidebar');
        await page.goto('show/9003');
        await expect(page.getByRole('heading', { level: 1, name: 'Silent Harbor' })).toBeVisible();
        await openSeasonMenu(page, en['trail.seasons']);
        await expect(item(page, /Season 2/)).toContainText('3 episodes · ★ 8.0');
        await expect(item(page, /Season 2/).locator('.season-badge')).toHaveCount(0);
        await expect(item(page, /Season 2/)).not.toHaveAttribute('data-state', /.+/);
    });

    test('never calls Specials "Upcoming"', async ({ page }) => {
        test.skip(test.info().project.name !== 'mobile', 'Wide screens show the seasons as a sidebar');
        await page.goto('show/9003');
        await expect(page.getByRole('heading', { level: 1, name: 'Silent Harbor' })).toBeVisible();
        await openSeasonMenu(page, en['trail.seasons']);
        await expect(item(page, /Specials/)).toBeVisible();
        await expect(item(page, /Specials/).locator('.season-badge')).toHaveCount(0);
        await expect(item(page, /Specials/)).not.toHaveAttribute('data-state', /.+/);
    });
});

test.describe('the seasons sidebar on the show page (wide screens)', () => {
    test('still marks the airing and the upcoming season', async ({ page }) => {
        test.skip(test.info().project.name === 'mobile', 'Phones show the seasons as a menu');
        await page.goto('show/9001');
        const sidebar = page.locator('.show-season-link');
        await expect(sidebar).toHaveCount(3);
        await expect(sidebar.filter({ hasText: 'Season 2' })).toContainText(en['season.airingNow']);
        await expect(sidebar.filter({ hasText: 'Season 3' })).toContainText(en['season.upcoming']);
        await expect(sidebar.filter({ hasText: 'Season 1' }).locator('.season-badge')).toHaveCount(0);
    });

    test('shows no badge on an undated season that has episodes and a rating', async ({ page }) => {
        test.skip(test.info().project.name === 'mobile', 'Phones show the seasons as a menu');
        await page.goto('show/9003');
        const sidebar = page.locator('.show-season-link');
        await expect(sidebar).toHaveCount(3);
        const two = sidebar.filter({ hasText: 'Season 2' });
        await expect(two).toContainText('3 episodes · ★ 8.0');
        await expect(two.locator('.season-badge')).toHaveCount(0);
    });

    test('never calls Specials "Upcoming"', async ({ page }) => {
        test.skip(test.info().project.name === 'mobile', 'Phones show the seasons as a menu');
        await page.goto('show/9003');
        const specials = page.locator('.show-season-link').filter({ hasText: 'Specials' });
        await expect(specials).toHaveCount(1);
        await expect(specials.locator('.season-badge')).toHaveCount(0);
    });
});
