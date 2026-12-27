import { readFileSync } from 'node:fs';
import { expect, test } from './support/test';

const deMessages = JSON.parse(readFileSync(new URL('../src/i18n/messages/de.json', import.meta.url), 'utf-8')) as Record<string, string>;

test.describe('the Next / Previous episode block on the show page looks like the link it is', () => {
    test('it is one link to the episode page and says "Episode details"', async ({ page }) => {
        await page.goto('show/9001');
        const block = page.locator('.RecentEpisodeTabContent:visible');
        await expect(block).toBeVisible();
        await expect(block).toHaveRole('link');
        await expect(block).toHaveAttribute('href', /\/show\/9001\/season\/\d+\/episode\/\d+$/);
        await expect(block.getByText('Episode details')).toBeVisible();
        // The block is still a single link, so the cue sits inside it
        await expect(page.getByRole('link', { name: /Episode details/ })).toHaveCount(1);

        await block.click();
        await expect(page).toHaveURL(/\/show\/9001\/season\/\d+\/episode\/\d+$/);
    });

    test('the cue is in the chosen language', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('language', 'de'));
        await page.goto('show/9001');
        await expect(page.locator('.RecentEpisodeTabContent:visible').getByText(deMessages['episode.details'])).toBeVisible();
    });

    test('the Previous episode has it too', async ({ page }) => {
        await page.goto('show/9001');
        await page.getByRole('tab', { name: 'Previous episode' }).click();
        await expect(page.locator('.RecentEpisodeTabContent:visible').getByText('Episode details')).toBeVisible();
    });

    test('hover and keyboard focus brighten the block and colour the title', async ({ page, isMobile }) => {
        test.skip(isMobile, 'needs a mouse: touch has no hover');
        await page.goto('show/9001');
        const block = page.locator('.RecentEpisodeTabContent:visible');
        const title = block.locator('.RecentEpisodeTabContent-name');
        const idleColour = await title.evaluate((element) => getComputedStyle(element).color);
        const idleBorder = await block.evaluate((element) => getComputedStyle(element).borderColor);

        await block.hover();
        await expect(title).not.toHaveCSS('color', idleColour);
        await expect(block).not.toHaveCSS('border-color', idleBorder);

        await page.mouse.move(0, 0);
        await expect(title).toHaveCSS('color', idleColour);
        await block.focus();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Shift+Tab');
        await expect(block).toBeFocused();
        await expect(title).not.toHaveCSS('color', idleColour);
    });
});
