import fs from 'node:fs';
import { expect, test } from './support/test';

const en: Record<string, string> = JSON.parse(fs.readFileSync(new URL('../src/i18n/messages/en.json', import.meta.url), 'utf8'));
const NOTE = en['language.machineTranslated'];

test.describe('language controls', () => {
    test('the header buttons have room between them', async ({ page }) => {
        await page.goto('./');
        const language = await page.getByRole('button', { name: en['language.change'] }).boundingBox();
        const settings = await page.getByRole('button', { name: en['settings.open'] }).boundingBox();
        expect(language && settings).toBeTruthy();
        const gap = Math.max(settings!.x - (language!.x + language!.width), language!.x - (settings!.x + settings!.width));
        expect(gap).toBeGreaterThanOrEqual(8);
    });

    test('the header menu is compact: the machine-translation notice is in Settings only', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('button', { name: en['language.change'] }).click();
        await expect(page.getByRole('menu')).toBeVisible();
        await expect(page.getByText(NOTE, { exact: true })).toHaveCount(0);
        await page.keyboard.press('Escape');

        await page.getByRole('button', { name: en['settings.open'] }).click();
        await page.getByRole('button', { name: `${en['language.label']}: English` }).click();
        await expect(page.getByText(NOTE, { exact: true })).toBeVisible();
    });

    test('on a short screen the Settings language menu stays on screen and every language can be reached', async ({ page }) => {
        await page.setViewportSize({ width: 600, height: 300 });
        await page.goto('./');
        await page.getByRole('button', { name: en['settings.open'] }).click();
        await page.getByRole('button', { name: `${en['language.label']}: English` }).scrollIntoViewIfNeeded();
        await page.getByRole('button', { name: `${en['language.label']}: English` }).click();
        const menu = page.getByRole('menu');
        await expect(menu).toBeVisible();

        // The menu itself is inside the window...
        const box = (await menu.boundingBox())!;
        const height = page.viewportSize()!.height;
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height).toBeLessThanOrEqual(height + 1);

        // ...and scrolls, so the first and the last item can both be brought into view
        const first = page.getByRole('menuitemradio', { name: 'English' });
        const last = page.getByRole('menuitemradio', { name: 'Deutsch' });
        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport();
        await first.scrollIntoViewIfNeeded();
        await expect(first).toBeInViewport();
    });
});
