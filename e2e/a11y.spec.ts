import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Entrance animations make colours and positions unreliable: wait until the finite ones have ended (shimmers loop forever) */
async function settled(page: Page) {
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity).length)).toBe(0);
}

async function expectNoViolations(page: Page) {
    await settled(page);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const report = violations.map((v) => `${v.impact} ${v.id}: ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n    ')}`);
    expect(report, 'accessibility violations (axe, WCAG 2.2 AA + best practice)').toEqual([]);
}

test.describe('accessibility scans (axe)', () => {
    test('home', async ({ page }) => { await page.goto('./'); await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible(); await expectNoViolations(page); });
    test('show', async ({ page }) => { await page.goto('show/9001'); await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible(); await expectNoViolations(page); });
    test('season, with its poster carousel', async ({ page }) => {
        await page.goto('show/9001/season/1');
        await expect(page.getByRole('region', { name: 'Season posters' })).toBeVisible();
        await expectNoViolations(page);
    });
    test('episode', async ({ page }) => { await page.goto('show/9001/season/2/episode/1'); await expect(page.getByText('What happens in episode 1 of season 2.')).toBeVisible(); await expectNoViolations(page); });
    test('search results page', async ({ page }) => { await page.goto('search?q=harbor'); await expect(page.getByText('A fishing town keeps a promise')).toBeVisible(); await expectNoViolations(page); });
    test('search dropdown', async ({ page }) => {
        await page.goto('./');
        await page.getByLabel('Search for a tv show').fill('moon');
        await expect(page.getByRole('link', { name: /Moonlit Bakery.*night-shift bakery/ })).toBeVisible();
        await expectNoViolations(page);
    });
    test('settings dialog', async ({ page }) => { await page.goto('./'); await page.getByRole('button', { name: 'Open Settings' }).click(); await expect(page.getByRole('dialog')).toBeVisible(); await expectNoViolations(page); });
    test('a show that is not in the demo', async ({ page }) => { await page.goto('show/12345'); await expect(page.getByText("That one isn't in the demo")).toBeVisible(); await expectNoViolations(page); });
    test('terms of service', async ({ page }) => { await page.goto('tos'); await expectNoViolations(page); });

    test('with the optional features switched on (trailers, home filters, episode ratings)', async ({ page }) => {
        await page.addInitScript(() => { for (const key of ['isYoutubeEnabled', 'isHomeFiltersEnabled', 'isSeasonRatingsEnabled']) { localStorage.setItem(key, '1'); } });
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expectNoViolations(page);
        await page.goto('show/9001/season/1');
        await expect(page.getByText('The story of season 1.')).toBeVisible();
        await expectNoViolations(page);
    });
});

test.describe('keyboard', () => {
    test('Settings opens into the dialog and focus comes back to its button', async ({ page }) => {
        await page.goto('./');
        const trigger = page.getByRole('button', { name: 'Open Settings' });
        await trigger.focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('dialog')).toBeVisible();
        expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toBeHidden();
        await expect(trigger).toBeFocused();
    });

    test('every control you Tab to shows where focus is', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        for (let i = 0; i < 10; i++) {
            await page.keyboard.press('Tab');
            const indicator = await page.evaluate(() => {
                const el = document.activeElement as HTMLElement;
                const drawsRing = (node: Element) => {
                    const style = getComputedStyle(node);
                    return (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== 'none';
                };
                // The search box draws its ring on the box around it, so look at the element and its two nearest parents
                const candidates = [el, el.parentElement, el.parentElement?.parentElement].filter((node): node is HTMLElement => !!node);
                return { name: `${el.tagName.toLowerCase()} ${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}`, ok: candidates.some(drawsRing) };
            });
            expect(indicator.ok, `no visible focus indicator on: ${indicator.name}`).toBe(true);
        }
    });
});

test.describe('Calm mode', () => {
    // The season page's poster carousel moves on by itself every 5 seconds
    const firstPosterLeft = (page: Page) => page.locator('.TVSeasonOverviewContent-overview-seasonImages-img-cont').first().evaluate((el) => Math.round(el.getBoundingClientRect().left));

    test('the carousel moves on by itself in the normal, animated site', async ({ page }) => {
        await page.goto('show/9001/season/1');
        await expect(page.getByRole('region', { name: 'Season posters' })).toBeVisible();
        await settled(page);
        const before = await firstPosterLeft(page);
        await page.clock.runFor(5500);
        await expect.poll(() => firstPosterLeft(page)).not.toBe(before);
    });

    test('it waits while the pointer is over it', async ({ page }) => {
        await page.goto('show/9001/season/1');
        const carousel = page.getByRole('region', { name: 'Season posters' });
        await expect(carousel).toBeVisible();
        await settled(page);
        const before = await firstPosterLeft(page);
        await carousel.hover();
        await page.clock.runFor(12000);
        await page.waitForTimeout(700);
        expect(await firstPosterLeft(page)).toBe(before);
    });

    test('it stays still when the device asks for reduced motion', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('show/9001/season/1');
        await expect(page.getByRole('region', { name: 'Season posters' })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'on');
        const before = await firstPosterLeft(page);
        await page.clock.runFor(12000);
        await page.waitForTimeout(700);
        expect(await firstPosterLeft(page)).toBe(before);
    });

    test('it follows the device until you choose, and then your choice wins and is remembered', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('./');
        await page.getByRole('button', { name: 'Open Settings' }).click();
        const calm = page.getByRole('switch', { name: /Calm mode/ });
        await expect(calm).toBeChecked();

        await calm.click(); // choose "not calm" although the device asks for reduced motion
        await expect(calm).not.toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'off');

        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'off');
        await page.getByRole('button', { name: 'Open Settings' }).click();
        await expect(page.getByRole('switch', { name: /Calm mode/ })).not.toBeChecked();
    });

    test('it is off by default for everyone else, and turning it on is remembered', async ({ page }) => {
        await page.goto('./');
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'off');
        await page.getByRole('button', { name: 'Open Settings' }).click();
        await page.getByRole('switch', { name: /Calm mode/ }).click();
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'on');
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-calm', 'on');
    });
});
