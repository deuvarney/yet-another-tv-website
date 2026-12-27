import fs from 'node:fs';
import { expect, test } from './support/test';

// A season or episode with no title of its own gets TMDB's English default ("Season 2", "Episode 2"), whatever language is asked for.
// The site shows those in its own language (src/utils/names.ts), and keeps real titles as they are.
// In the invented snapshot every season is called "Season N", and Moonlit Bakery's second episode is "Episode 2" (the others have real titles).

const messages = (code: string): Record<string, string> => JSON.parse(fs.readFileSync(new URL(`../src/i18n/messages/${code}.json`, import.meta.url), 'utf8'));
const german = messages('de');
const fill = (text: string, number: number) => text.replace('{number}', String(number));

test.describe('generic season and episode names', () => {
    test('are shown in the visitor\'s language', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('language', 'de'));
        const season2 = fill(german['season.number'], 2);
        const episode2 = fill(german['episode.number'], 2);

        await page.goto('show/9001');
        await expect(page.getByText(season2, { exact: true }).first()).toBeVisible();
        await expect(page.getByText('Season 2', { exact: true })).toHaveCount(0);

        await page.goto('show/9002/season/1');
        await expect(page.getByRole('heading', { level: 1, name: fill(german['season.number'], 1) })).toBeVisible();
        await expect(page.getByText(episode2, { exact: true }).first()).toBeVisible();
        await expect(page.getByText('Episode 2', { exact: true })).toHaveCount(0);
        // A real title stays as it is
        await expect(page.getByText('Moonlit Bakery: S1E1').first()).toBeVisible();

        await page.goto('show/9002/season/1/episode/2');
        await expect(page.getByRole('heading', { level: 1, name: episode2 })).toBeVisible();
    });

    test('are unchanged in English', async ({ page }) => {
        await page.goto('show/9002/season/1');
        await expect(page.getByRole('heading', { level: 1, name: 'Season 1' })).toBeVisible();
        await expect(page.getByText('Episode 2', { exact: true }).first()).toBeVisible();
    });
});
