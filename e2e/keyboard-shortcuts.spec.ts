import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

// Keyboard shortcuts (#44)
const FIELD = 'Search for a tv show';

test.describe('keyboard shortcuts', () => {
    test('/ focuses the search field, and typing a / in it just types', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await page.keyboard.press('/');
        await expect(page.getByLabel(FIELD)).toBeFocused();
        await page.keyboard.type('a/b');
        await expect(page.getByLabel(FIELD)).toHaveValue('a/b');
    });

    test('? lists the shortcuts, and Escape closes the list', async ({ page }) => {
        await page.goto('./');
        await page.keyboard.press('?');
        const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
        await expect(dialog).toBeVisible();
        await expect(dialog.locator('kbd')).toHaveText(['/', '?', 'g', 'h', 'g', 'c', '[', ']']);
        await expectNoViolations(page);
        await page.keyboard.press('Escape');
        await expect(dialog).toHaveCount(0);

    });

    test('the list is in the app\'s dialog design: grouped in cards, and it fits a phone (#155)', async ({ page }) => {
        await page.goto('./');
        await page.keyboard.press('?');
        const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
        await expect(dialog.getByRole('region', { name: 'General' }).locator('kbd')).toHaveText(['/', '?']);
        await expect(dialog.getByRole('region', { name: 'Getting around' }).locator('kbd')).toHaveText(['g', 'h', 'g', 'c', '[', ']']);

        // Nothing sticks out of the panel (a narrow phone stacks the keys above the sentence)
        const viewport = page.viewportSize()!;
        await expect.poll(async () => {
            const box = (await dialog.boundingBox())!; // it slides in, so wait until it has settled
            return box.x >= 0 && box.x + box.width <= viewport.width;
        }).toBe(true);
        expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    });

    test('the footer button opens the same list, for people who do not know the key', async ({ page, isMobile }) => {
        test.skip(isMobile, 'a touch screen has no keyboard: the button is not shown');
        await page.goto('./');
        await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
        await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
    });

    test('g then h goes home', async ({ page }) => {
        await page.goto('show/9001');
        await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible();
        await page.keyboard.press('g');
        await page.keyboard.press('h');
        await expect(page).toHaveURL(/yet-another-tv-website\/?$/);
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
    });

    test('[ and ] step between the episodes of a season', async ({ page }) => {
        await page.goto('show/9001/season/1/episode/2');
        await expect(page.getByText('What happens in episode 2 of season 1.')).toBeVisible();
        await page.keyboard.press(']');
        await expect(page).toHaveURL(/episode\/3$/);
        await expect(page.getByText('What happens in episode 3 of season 1.')).toBeVisible();
        await page.keyboard.press('[');
        await expect(page).toHaveURL(/episode\/2$/);
        await expect(page.getByText('What happens in episode 2 of season 1.')).toBeVisible();
        await page.keyboard.press('[');
        await expect(page).toHaveURL(/episode\/1$/);
        await expect(page.getByText('What happens in episode 1 of season 1.')).toBeVisible();
        // Nothing before the first episode, and nothing on a page that has no episodes
        await page.keyboard.press('[');
        await expect(page).toHaveURL(/episode\/1$/);
    });

    test('the keys do nothing while a dialog is open', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('button', { name: 'Open Settings' }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.keyboard.press('?');
        await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toHaveCount(0);
    });

    test('they can be turned off in Settings (and the list says so)', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('button', { name: 'Open Settings' }).click();
        await page.getByRole('dialog').getByRole('switch', { name: 'Keyboard shortcuts' }).click();
        await page.keyboard.press('Escape');
        expect(await page.evaluate(() => localStorage.getItem('keyboardShortcutsEnabled'))).toBe('0');

        await page.keyboard.press('/');
        await expect(page.getByLabel(FIELD)).not.toBeFocused();
        await page.keyboard.press('?');
        await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toHaveCount(0);
        // The list itself still opens from the footer (not on a touch screen, which has no keyboard), and says they are off
        if (await page.getByRole('button', { name: 'Keyboard shortcuts' }).isVisible()) {
            await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
            await expect(page.getByText('Shortcuts are turned off.')).toBeVisible();
        }
    });
});
