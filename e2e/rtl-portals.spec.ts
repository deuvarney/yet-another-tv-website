import fs from 'node:fs';
import type { Locator } from '@playwright/test';
import { expect, test } from './support/test';

// Issue #123: Radix draws menus, popovers and dialogs in a portal at the end of <body> and takes their reading direction from its own
// DirectionProvider (src/i18n/Direction.tsx), not from <html dir>. Without it the header language menu and the season/episode menus were
// laid out left to right in Arabic. Each piece below is opened in Arabic and in English: its computed `direction` must follow the language,
// and the first line of text must sit on the start side (the right in Arabic, the left in English).

const messages = (code: string): Record<string, string> => JSON.parse(fs.readFileSync(new URL(`../src/i18n/messages/${code}.json`, import.meta.url), 'utf8'));
const LANGUAGES = [
    { code: 'ar', dir: 'rtl', start: 'right', name: 'العربية' },
    { code: 'en', dir: 'ltr', start: 'left', name: 'English' },
] as const;

/** The direction of the portalled content, and which side its first text (`first`) is nearer to */
async function layout(content: Locator, first: string) {
    return content.evaluate((element, selector) => {
        const text = element.querySelector(selector);
        if (!text) { throw new Error(`nothing matches ${selector}`); }
        const range = document.createRange();
        range.selectNodeContents(text);
        const box = range.getBoundingClientRect();
        const outer = element.getBoundingClientRect();
        return { direction: getComputedStyle(element).direction, start: box.left - outer.left < outer.right - box.right ? 'left' : 'right' };
    }, first);
}

async function expectStartSide(content: Locator, first: string, language: (typeof LANGUAGES)[number]) {
    await expect(content).toBeVisible();
    // The panel fades and slides in: wait for it to stop moving before measuring
    await expect.poll(async () => JSON.stringify(await layout(content, first))).toBe(JSON.stringify({ direction: language.dir, start: language.start }));
}

for (const language of LANGUAGES) {
    const text = messages(language.code);

    test.describe(`portalled content in ${language.code}`, () => {
        test.beforeEach(async ({ page }) => {
            await page.addInitScript(({ code }) => {
                try {
                    localStorage.setItem('language', code);
                    localStorage.setItem('isYoutubeEnabled', '1');
                    localStorage.setItem('isHomeFiltersEnabled', '1');
                } catch { /* a frame without storage */ }
            }, { code: language.code });
        });

        test('the header language menu', async ({ page }) => {
            await page.goto('./');
            await page.getByRole('button', { name: text['language.change'] }).click();
            const menu = page.getByRole('menu');
            await expectStartSide(menu, 'span[lang]', language);
            await expect(menu).toHaveAttribute('dir', language.dir);
            // The chosen language's mark is at the start of its row
            const row = menu.getByRole('menuitemradio', { name: language.name });
            await expect(row).toBeChecked();
            const [mark, label] = await Promise.all([row.locator('svg, span').first().boundingBox(), row.locator('span[lang]').boundingBox()]);
            expect(mark && label).toBeTruthy();
            expect(mark!.x < label!.x).toBe(language.dir === 'ltr');
        });

        test('the language menu in Settings, and the Settings dialog', async ({ page }) => {
            await page.goto('./');
            await page.getByRole('button', { name: text['settings.open'] }).click();
            const dialog = page.getByRole('dialog');
            await expectStartSide(dialog, 'h2', language);
            await page.getByRole('button', { name: `${text['language.label']}: ${language.name}` }).click();
            const menu = page.getByRole('menu');
            await expectStartSide(menu, 'span[lang]', language);
        });

        test("the What's new dialog", async ({ page }) => {
            await page.goto('./');
            await page.getByRole('button', { name: text['whatsNew.open'] }).click();
            await expectStartSide(page.getByRole('dialog'), 'h2', language);
        });

        test('the home filter popover', async ({ page }) => {
            await page.goto('./');
            await page.locator('.filter-chip').first().click();
            await expectStartSide(page.locator('.filter-popover'), 'h3', language);
        });

        test('the season menu on a season page and the episode menu on an episode page', async ({ page }) => {
            await page.goto('show/9001/season/1');
            await page.getByRole('button', { name: text['trail.seasons'], exact: true }).click();
            const menu = page.getByRole('menu');
            await expectStartSide(menu, '.hero-menu-label', language);
            await expect(menu).toHaveAttribute('dir', language.dir);
            await page.keyboard.press('Escape');
            await expect(menu).toHaveCount(0);

            // The episode list is a menu on a phone only (a sidebar elsewhere)
            await page.setViewportSize({ width: 390, height: 844 });
            await page.goto('show/9001/season/1/episode/1');
            await page.getByRole('button', { name: text['season.episodes'], exact: true }).click();
            // (each row starts with its number)
            await expectStartSide(page.getByRole('menu'), '.hero-menu-badge', language);
        });

        test('the video dialog', async ({ page }) => {
            // The embedded player is not part of the test (and the network is blocked)
            await page.route(/youtube-nocookie\.com/, (route) => route.fulfill({ body: '' }));
            await page.goto('show/9001/season/1');
            await page.locator('.VideoDialogList-icon-button').first().click();
            await expectStartSide(page.getByRole('dialog'), 'h2', language);
        });

        test('the Rating and Sort panels on the search page', async ({ page }) => {
            await page.goto('search?q=e');
            const chips = page.locator('.search-filters .choice-chip');
            await expect(chips).toHaveCount(2);
            for (let index = 0; index < 2; index++) {
                await chips.nth(index).click();
                await expectStartSide(page.getByRole('menu'), '.choice-option-label', language);
                await page.keyboard.press('Escape');
                await expect(page.getByRole('menu')).toHaveCount(0);
            }
        });
    });
}

/** Whatever the page is, a new portalled menu follows the language without being told: it is the provider, not each menu */
test('the direction follows a language chosen while the page is open', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: messages('en')['language.change'] }).click();
    await page.getByRole('menuitemradio', { name: 'العربية' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.getByRole('button', { name: messages('ar')['language.change'] }).click();
    await expectStartSide(page.getByRole('menu'), 'span[lang]', LANGUAGES[0]);
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await page.getByRole('button', { name: messages('en')['language.change'] }).click();
    await expectStartSide(page.getByRole('menu'), 'span[lang]', LANGUAGES[1]);
});
