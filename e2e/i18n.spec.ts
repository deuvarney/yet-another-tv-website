import fs from 'node:fs';
import type { Page } from '@playwright/test';
import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

type Messages = Record<string, string>;
const read = (code: string): Messages => JSON.parse(fs.readFileSync(new URL(`../src/i18n/messages/${code}.json`, import.meta.url), 'utf8'));
const english = read('en');
const CODES = ['en', 'zh-Hans', 'hi', 'es', 'ar', 'pt-BR', 'fr', 'ja', 'de'];
const NAMES: Record<string, string> = { en: 'English', 'zh-Hans': '简体中文', hi: 'हिन्दी', es: 'Español', ar: 'العربية', 'pt-BR': 'Português (Brasil)', fr: 'Français', ja: '日本語', de: 'Deutsch' };

const html = (page: Page) => page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir }));
const languageButton = (page: Page, code = 'en') => page.getByRole('button', { name: read(code)['language.change'] });
const useLanguage = (page: Page, code: string) => page.addInitScript((value) => localStorage.setItem('language', value), code);
// The snapshot has German titles for two shows (see e2e/support/snapshot.ts), so a show is called by whichever name the language gives it
const MOONLIT = /Moonlit Bakery|Mondschein-Bäckerei/;
const LIGHTHOUSE = /The Lighthouse Keepers|Die Leuchtturmwärter/;
const home = async (page: Page) => { await page.goto('./'); await expect(page.getByRole('link', { name: MOONLIT })).toBeVisible(); };

/** Chooses a language from the header menu, like a visitor would */
async function choose(page: Page, from: string, to: string) {
    await languageButton(page, from).click();
    await page.getByRole('menuitemradio', { name: NAMES[to] }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', to);
}

test.describe('the browser asks for Spanish', () => {
    test.use({ locale: 'es-ES' });

    test('the site starts in Spanish without being asked', async ({ page }) => {
        await home(page);
        expect(await html(page)).toEqual({ lang: 'es', dir: 'ltr' });
        await expect(page.getByRole('button', { name: read('es')['settings.open'] })).toBeVisible();
        await expect(page.getByLabel(read('es')['search.label'])).toBeVisible();
        // Detecting is not choosing: nothing is saved, so the site keeps following the browser
        expect(await page.evaluate(() => localStorage.getItem('language'))).toBeNull();
    });

    test('a choice made on the site beats the browser, and is still there after a reload', async ({ page }) => {
        await home(page);
        await choose(page, 'es', 'fr');
        await expect(page.getByLabel(read('fr')['search.label'])).toBeVisible();
        await page.reload();
        await expect(page.getByLabel(read('fr')['search.label'])).toBeVisible();
        expect(await html(page)).toEqual({ lang: 'fr', dir: 'ltr' });
        expect(await page.evaluate(() => localStorage.getItem('language'))).toBe('fr');
    });

    test('"use my browser\'s language" forgets the choice', async ({ page }) => {
        await useLanguage(page, 'de');
        await home(page);
        expect((await html(page)).lang).toBe('de');
        await languageButton(page, 'de').click();
        await page.getByRole('menuitem', { name: read('de')['language.followBrowser'] }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'es');
        expect(await page.evaluate(() => localStorage.getItem('language'))).toBeNull();
    });
});

test.describe('other browser languages', () => {
    test.describe('Traditional Chinese (Taiwan) gets the Simplified translation', () => {
        test.use({ locale: 'zh-TW' });
        test('zh-TW', async ({ page }) => { await home(page); expect((await html(page)).lang).toBe('zh-Hans'); });
    });
    test.describe('Brazilian Portuguese', () => {
        test.use({ locale: 'pt-BR' });
        test('pt-BR', async ({ page }) => { await home(page); expect((await html(page)).lang).toBe('pt-BR'); });
    });
    test.describe('a language the site does not have falls back to English', () => {
        test.use({ locale: 'sv-SE' });
        test('sv-SE', async ({ page }) => { await home(page); expect(await html(page)).toEqual({ lang: 'en', dir: 'ltr' }); });
    });
    test.describe('Arabic is laid out right to left', () => {
        test.use({ locale: 'ar-EG' });
        test('ar-EG', async ({ page }) => {
            await home(page);
            expect(await html(page)).toEqual({ lang: 'ar', dir: 'rtl' });
            // The logo is at the start of the header, which in right-to-left is the right-hand side; the buttons are at the far left
            const logo = await page.locator('.app-header a').first().boundingBox();
            const settings = await page.getByTestId('language-button').boundingBox();
            expect(logo!.x).toBeGreaterThan(settings!.x);
        });
    });
});

test.describe('the language menu', () => {
    test('switching language changes the text, and Arabic flips the page direction (and back)', async ({ page }) => {
        await home(page);
        expect(await html(page)).toEqual({ lang: 'en', dir: 'ltr' });
        await choose(page, 'en', 'ar');
        expect(await html(page)).toEqual({ lang: 'ar', dir: 'rtl' });
        await expect(page.getByLabel(read('ar')['search.label'])).toBeVisible();
        await expect(page.getByRole('button', { name: 'Open Settings' })).toHaveCount(0);
        await choose(page, 'ar', 'en');
        expect(await html(page)).toEqual({ lang: 'en', dir: 'ltr' });
        await expect(page.getByLabel('Search for a tv show')).toBeVisible();
    });

    test('every language is listed under its own name, the current one is checked', async ({ page }) => {
        await home(page);
        await languageButton(page).click();
        for (const code of CODES) { await expect(page.getByRole('menuitemradio', { name: NAMES[code] })).toBeVisible(); }
        await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeChecked();
        // The machine-translation notice lives in Settings (see language-menu.spec.ts); the header menu stays compact
        await expect(page.getByText(english['language.machineTranslated'], { exact: true })).toHaveCount(0);
    });

    test('works from the keyboard alone, and focus returns to the button', async ({ page }) => {
        await home(page);
        const button = languageButton(page);
        await button.focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('menu')).toBeVisible();
        // Focus lands on the first language, then the arrow keys move through the list
        await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(page.getByRole('menuitemradio', { name: NAMES['zh-Hans'] })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toBeHidden();
        const code = (await html(page)).lang;
        await expect(languageButton(page, code)).toBeFocused();
    });

    test('the Settings dialog has a language picker too', async ({ page }) => {
        await home(page);
        await page.getByRole('button', { name: 'Open Settings' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('button', { name: /^Language: English/ }).click();
        await page.getByRole('menuitemradio', { name: NAMES.ja }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
        await expect(dialog.getByRole('heading', { name: read('ja')['settings.title'] })).toBeVisible();
    });

    test('says so when a language cannot be loaded, and changes nothing', async ({ page, problems }) => {
        await home(page);
        await page.context().route(/\/assets\/de-[^/]*\.js/, (route) => route.abort());
        await languageButton(page).click();
        await page.getByRole('menuitemradio', { name: NAMES.de }).click();
        await expect(page.getByRole('alert')).toHaveText(english['language.loadFailed']);
        expect((await html(page)).lang).toBe('en');
        expect(await page.evaluate(() => localStorage.getItem('language'))).toBeNull();
        problems.length = 0; // the refused download is the point of this test
    });
});

/** Every page, with something to wait for that does not depend on the language (the snapshot's data is English) */
const PAGES: Array<[string, string, (page: Page) => Promise<unknown>]> = [
    ['home', './', (page) => expect(page.getByRole('link', { name: MOONLIT })).toBeVisible()],
    ['show', 'show/9001', (page) => expect(page.getByRole('heading', { name: LIGHTHOUSE })).toBeVisible()],
    ['season', 'show/9001/season/1', (page) => expect(page.getByText('The story of season 1.')).toBeVisible()],
    ['episode', 'show/9001/season/2/episode/1', (page) => expect(page.getByText('What happens in episode 1 of season 2.')).toBeVisible()],
    ['search', 'search?q=harbor', (page) => expect(page.getByText('A fishing town keeps a promise')).toBeVisible()],
    ['terms', 'tos', (page) => expect(page.getByRole('heading', { level: 1 })).toBeVisible()],
];

/** Message keys ("settings.title") or the English text must not show up where a translation should be */
async function visibleTexts(page: Page): Promise<string> {
    return page.evaluate(() => {
        const attributes = ['aria-label', 'alt', 'title', 'placeholder'];
        const found = [document.body.innerText];
        document.querySelectorAll('*').forEach((el) => attributes.forEach((name) => { const value = el.getAttribute(name); if (value) { found.push(value); } }));
        return found.join('\n');
    });
}

test.describe('no message keys show through', () => {
    for (const code of CODES) {
        test(code, async ({ page }) => {
            await useLanguage(page, code);
            const keys = Object.keys(english);
            for (const [name, path, ready] of PAGES) {
                await page.goto(path);
                await ready(page);
                const text = await visibleTexts(page);
                expect(keys.filter((key) => text.includes(key)), `${name} in ${code}`).toEqual([]);
                expect(await html(page), `${name} in ${code}`).toEqual({ lang: code, dir: code === 'ar' ? 'rtl' : 'ltr' });
                if (code !== 'en') { expect(text, `${name} still has English chrome in ${code}`).not.toContain('Open Settings'); }
            }
            await page.getByRole('button', { name: read(code)['settings.open'] }).click();
            await expect(page.getByRole('dialog')).toBeVisible();
            const text = await visibleTexts(page);
            expect(keys.filter((key) => text.includes(key)), `settings in ${code}`).toEqual([]);
        });
    }
});

// While a menu is open, Radix hides the rest of the page from screen readers (aria-hidden) and renders the menu outside any
// landmark; axe flags both, but both are the intended way a modal menu works
const MENU_RULES = ['aria-hidden-focus', 'region'];

test.describe('accessibility scans in other languages (axe)', () => {
    for (const code of ['ar', 'ja', 'de']) {
        test(`${code}: pages, the language menu and Settings`, async ({ page }) => {
            await useLanguage(page, code);
            for (const [, path, ready] of PAGES.filter(([name]) => name !== 'search')) {
                await page.goto(path);
                await ready(page);
                await expectNoViolations(page);
            }
            await page.goto('./');
            await languageButton(page, code).click();
            await expect(page.getByRole('menu')).toBeVisible();
            await expectNoViolations(page, MENU_RULES);
            await page.keyboard.press('Escape');
            await page.getByRole('button', { name: read(code)['settings.open'] }).click();
            await expect(page.getByRole('dialog')).toBeVisible();
            await expectNoViolations(page);
        });
    }
});
