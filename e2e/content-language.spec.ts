import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

// Show titles and descriptions follow the site's language: in demo mode from the snapshot's translations (e2e/support/snapshot.ts has
// German for two of its three shows), and with a visitor's own key by asking TMDB for the language.

const useLanguage = (page: Page, code: string) => page.addInitScript((value) => localStorage.setItem('language', value), code);

/** Chooses a language from the header menu, like a visitor would */
async function choose(page: Page, from: string, to: { code: string; name: string }) {
    await page.getByRole('button', { name: from }).click();
    await page.getByRole('menuitemradio', { name: to.name }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', to.code);
}

test.describe('demo mode', () => {
    test('the home list, a show page and search use the translated titles and descriptions', async ({ page }) => {
        await useLanguage(page, 'de');
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Mondschein-Bäckerei/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Die Leuchtturmwärter/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toHaveCount(0);

        // A show with no translation stays English, rather than showing a blank
        await expect(page.getByRole('link', { name: /Silent Harbor/ })).toBeVisible();

        await page.getByRole('link', { name: /Die Leuchtturmwärter/ }).first().click();
        await expect(page.getByRole('heading', { name: 'Die Leuchtturmwärter' })).toBeVisible();
        await expect(page.getByText('Zwei Schwestern erben einen Leuchtturm')).toBeVisible();

        // Searching finds a show by its translated title, and by the English one
        await page.goto('search?q=mondschein');
        await expect(page.getByText('Eine Nachtschicht-Bäckerei')).toBeVisible();
        await page.goto('search?q=moonlit');
        await expect(page.getByText('Eine Nachtschicht-Bäckerei')).toBeVisible();
    });

    test('choosing another language in the menu changes the titles without reloading the page', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await page.evaluate(() => { (window as unknown as { __kept: boolean }).__kept = true; });

        await choose(page, 'Change language', { code: 'de', name: 'Deutsch' });
        await expect(page.getByRole('link', { name: /Mondschein-Bäckerei/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toHaveCount(0);
        expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true); // the same page, not a reload

        await choose(page, 'Sprache ändern', { code: 'en', name: 'English' });
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
    });

    test('a language with no translations in the snapshot shows English', async ({ page }) => {
        await useLanguage(page, 'fr'); // the snapshot has no translations/fr.json
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await page.getByRole('link', { name: /Moonlit Bakery/ }).first().click();
        await expect(page.getByRole('heading', { name: 'Moonlit Bakery' })).toBeVisible();
    });
});

test.describe('with a visitor\'s own key', () => {
    /** TMDB stand-in: lists answer in the language they are asked for, and every request is noted */
    async function mockTmdb(page: Page) {
        const asked: { path: string; language: string | null }[] = [];
        await page.addInitScript(() => localStorage.setItem('tmdbApiKey', '00000000000000000000000000000000'));
        await page.route('https://api.themoviedb.org/**', (route) => {
            const url = new URL(route.request().url());
            const language = url.searchParams.get('language');
            asked.push({ path: url.pathname.replace('/3/', ''), language });
            if (/\/(trending\/tv|tv\/popular)/.test(url.pathname)) {
                const name = language === 'de-DE' ? 'Deutsche Serie' : 'English Series';
                return route.fulfill({ json: { page: 1, total_pages: 1, total_results: 1, results: [{ id: 42, name, original_name: name, overview: '', poster_path: null, backdrop_path: null, genre_ids: [18], first_air_date: '2025-01-01', original_language: 'en', origin_country: ['US'], popularity: 1, vote_average: 7, vote_count: 3 }] } });
            }
            return route.fulfill({ json: url.pathname.includes('genre') ? { genres: [] } : {} });
        });
        return asked;
    }

    test('lists are asked for in the site\'s language, and load again when it changes', async ({ page }) => {
        const asked = await mockTmdb(page);
        await page.goto('./');
        await expect(page.getByRole('link', { name: /English Series/ })).toBeVisible();
        // English is TMDB's default, so nothing extra is sent
        expect(asked.filter((request) => request.path.includes('trending')).every((request) => request.language === null)).toBe(true);

        await choose(page, 'Change language', { code: 'de', name: 'Deutsch' });
        await expect(page.getByRole('link', { name: /Deutsche Serie/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /English Series/ })).toHaveCount(0); // replaced, not added to
        expect(asked.some((request) => request.path.includes('trending') && request.language === 'de-DE')).toBe(true);
    });
});
