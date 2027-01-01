import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

// The "What's new" dialog (first release, 1.0.0): opens by itself once after an update (or, the first time it exists, for someone who
// had used the site before), never for a first visit, and always from the footer. Its text is in the app, so it needs no network.
test.use({ whatsNewSeen: false });

const DIALOG = { name: "What's new" };
const seenVersion = (page: import('@playwright/test').Page) => page.evaluate(() => JSON.parse(localStorage.getItem('lastSeenVersion') ?? 'null'));

test.describe("what's new", () => {
    test('a first visit is not greeted with it, and is recorded so an update later is noticed', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        expect(await seenVersion(page)).toMatch(/^\d+\.\d+\.\d+$/);
    });

    test('someone who had saved things here before opens it by themselves, once', async ({ page }) => {
        await page.addInitScript(() => { try { if (localStorage.getItem('lastSeenVersion') === null) { localStorage.setItem('calendarView', '"grid"'); } } catch { /* no storage */ } });
        await page.goto('./');
        const dialog = page.getByRole('dialog', DIALOG);
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText('Version 1.0.0');
        await expect(dialog.getByRole('heading', { level: 3 })).toHaveText(['Watchlist and calendar', 'Try it without a key', 'Works offline', 'Nine languages', 'Quicker to get around', 'Calm mode']);
        await expect(dialog.getByRole('link', { name: 'Full changelog' })).toHaveAttribute('href', /CHANGELOG\.md$/);
        await expectNoViolations(page);

        await dialog.getByRole('button', { name: 'Got it' }).click();
        await expect(dialog).toHaveCount(0);
        await page.reload();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('someone who saw an earlier version is shown the new one', async ({ page }) => {
        await page.addInitScript(() => { try { if (localStorage.getItem('lastSeenVersion') === null) { localStorage.setItem('lastSeenVersion', '"0.9.0"'); } } catch { /* no storage */ } });
        await page.goto('./');
        await expect(page.getByRole('dialog', DIALOG)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        expect(await seenVersion(page)).not.toBe('0.9.0');
    });

    test('the footer button opens it any time, and Escape gives the focus back', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        const button = page.getByRole('button', { name: "What's new" });
        await button.click();
        await expect(page.getByRole('dialog', DIALOG)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(button).toBeFocused();
    });

    test('opens with the connection cut (the text is in the app)', async ({ page, context }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await context.setOffline(true);
        await page.getByRole('button', { name: "What's new" }).click();
        await expect(page.getByRole('dialog', DIALOG).getByRole('heading', { level: 3 })).toHaveCount(6);
    });

    test.describe('in German', () => {
        test.use({ locale: 'de-DE' });
        test('is translated, with the date in German', async ({ page }) => {
            await page.goto('./');
            await page.getByRole('button', { name: 'Neuigkeiten' }).click();
            const dialog = page.getByRole('dialog', { name: 'Neuigkeiten' });
            await expect(dialog).toContainText('Version 1.0.0 vom 31. Dezember 2026');
            await expectNoViolations(page);
        });
    });
});
