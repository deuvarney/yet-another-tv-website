import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

test.describe('terms of service', () => {
    test('has one title, a summary and the five sections, and "On this page" lists them', async ({ page }) => {
        await page.goto('tos');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms of Service/Data Usage');
        await expect(page.getByRole('heading', { level: 2 })).toHaveText([
            'TL;DR',
            '1. The Movie Database API Key Requirement',
            '2. The Movie Database API Key Storage and Third-Party Access',
            '3. Limitation of Liability',
            '4. TMDB Content and Translations',
            '5. Amendments to the Terms',
        ]);
        const toc = page.getByRole('navigation', { name: 'On this page' });
        await expect(toc.getByRole('link')).toHaveCount(6);
        // English needs no machine-translation notice
        await expect(page.getByText('machine translation')).toHaveCount(0);
        await expect(page.getByRole('link', { name: 'The Movie Database', exact: true })).toHaveAttribute('href', 'https://www.themoviedb.org');
        await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
    });

    test('a link in "On this page" scrolls to its section, puts focus on the heading and keeps the address', async ({ page }) => {
        await page.goto('tos');
        const heading = page.getByRole('heading', { name: '5. Amendments to the Terms' });
        await expect(heading).not.toBeInViewport();
        await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Amendments to the Terms' }).click();
        await expect(heading).toBeInViewport();
        await expect(heading).toBeFocused();
        expect(new URL(page.url()).hash).toBe('#amendments');
        // The heading clears the sticky header instead of hiding behind it
        const [top, header] = await page.evaluate(() => [
            document.getElementById('amendments')!.getBoundingClientRect().top,
            document.querySelector('.app-header')!.getBoundingClientRect().bottom,
        ]);
        expect(top).toBeGreaterThanOrEqual(header);
    });

    test('opening the page with a section in the address goes straight to it', async ({ page }) => {
        await page.goto('tos#liability');
        const heading = page.getByRole('heading', { name: '3. Limitation of Liability' });
        await expect(heading).toBeInViewport();
        await expect(heading).toBeFocused();
    });

    test('the links can be reached with the keyboard', async ({ page }) => {
        await page.goto('tos');
        const toc = page.getByRole('navigation', { name: 'On this page' });
        await toc.getByRole('link', { name: 'Limitation of Liability' }).focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('heading', { name: '3. Limitation of Liability' })).toBeFocused();
    });

    test('has no accessibility violations after jumping to a section', async ({ page }) => {
        await page.goto('tos#storage');
        await expect(page.getByRole('heading', { name: /^2\. / })).toBeFocused();
        await expectNoViolations(page);
    });

    test.describe('in Arabic', () => {
        test.use({ locale: 'ar-EG' });
        test('reads right to left, shows the translation notice, and a section link still works', async ({ page }) => {
            await page.goto('tos');
            await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
            await expect(page.locator('.tos-hero-note')).toBeVisible();
            // The title starts at the right-hand edge of the page, and nothing runs off the side
            const title = await page.locator('h1').boundingBox();
            const viewport = page.viewportSize()!;
            expect(title!.x + title!.width).toBeGreaterThan(viewport.width / 2);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
            await page.locator('.tos-toc a').last().click();
            await expect(page.locator('#amendments')).toBeFocused();
        });
    });
});
