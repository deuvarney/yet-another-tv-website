import type { Locator, Page } from '@playwright/test';
import { settled } from './support/axe';
import { expect, test } from './support/test';

// Issue #21: the home toolbar (Popular/Trending switch and the Country / Language / Genres chips) tightens before it wraps.
// Wide: as before. Narrower: one row, then icon chips. On a phone: only the selected option of the switch shows its label.

const PHONE = { width: 390, height: 844 };
const MOONLIT = /Moonlit Bakery/;

const home = async (page: Page, viewport: { width: number; height: number }) => {
    await page.setViewportSize(viewport);
    await page.goto('./');
    await expect(page.getByRole('link', { name: MOONLIT })).toBeVisible();
    await settled(page); // the filters rise in when the page opens: measure once they stopped moving
};
const box = async (locator: Locator) => (await locator.boundingBox())!;
const switchButton = (page: Page, name: string) => page.locator('.show-type-switch').getByRole('button', { name });
/** The part of a switch button that holds its text: zero wide while only the icon shows */
const labelWidth = async (button: Locator) => (await box(button.locator('.show-type-label'))).width;
const sameRow = (a: { y: number; height: number }, b: { y: number; height: number }) => Math.abs((a.y + a.height / 2) - (b.y + b.height / 2)) < 12;

async function expectThumbUnder(page: Page, selected: Locator) {
    const thumb = page.locator('.show-type-switch-thumb');
    await expect.poll(async () => {
        const [t, b] = [await box(thumb), await box(selected)];
        return Math.max(Math.abs(t.x - b.x), Math.abs(t.width - b.width), Math.abs(t.y - b.y), Math.abs(t.height - b.height));
    }).toBeLessThan(2);
}

for (const [language, dir] of [['en', 'ltr'], ['ar', 'rtl']] as const) {
    test.describe(`on a phone (${language}, ${dir})`, () => {
        test.beforeEach(async ({ page }) => {
            await page.addInitScript((value) => localStorage.setItem('language', value), language);
        });
        const names = language === 'en' ? { popular: 'Popular', trending: 'Trending' } : { popular: 'الشائعة', trending: 'الرائجة' };

        test('the switch shows the label of the selected option only, and the thumb follows', async ({ page }) => {
            await home(page, PHONE);
            expect(await page.evaluate(() => document.documentElement.dir)).toBe(dir);
            const popular = switchButton(page, names.popular);
            const trending = switchButton(page, names.trending);

            // Trending is the page's starting choice. Its label is open, the other option is just an icon but still has its name
            await expect(trending).toHaveAttribute('aria-pressed', 'true');
            await expect(popular).toHaveAttribute('aria-pressed', 'false');
            expect(await labelWidth(trending)).toBeGreaterThan(30);
            expect(await labelWidth(popular)).toBe(0);
            await expectThumbUnder(page, trending);

            // Both are comfortable touch targets, the icon-only one as well
            for (const button of [popular, trending]) {
                const { width, height } = await box(button);
                expect(width).toBeGreaterThanOrEqual(43.9);
                expect(height).toBeGreaterThanOrEqual(43.9);
            }

            // Tapping the icon selects it, its label opens and the other one closes; the thumb ends up under it
            await popular.click();
            await expect(popular).toHaveAttribute('aria-pressed', 'true');
            await expect(trending).toHaveAttribute('aria-pressed', 'false');
            await expect.poll(() => labelWidth(popular)).toBeGreaterThan(30);
            await expect.poll(() => labelWidth(trending)).toBe(0);
            await expectThumbUnder(page, popular);
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(language === 'en' ? /Popular/ : /.+/);

            // And back
            await trending.click();
            await expect(trending).toHaveAttribute('aria-pressed', 'true');
            await expectThumbUnder(page, trending);
        });

        test('the switch and the three chips share one row that does not scroll sideways', async ({ page }) => {
            await home(page, PHONE);
            const track = await box(page.locator('.show-type-switch'));
            const chips = page.locator('.show-filters .filter-chip');
            await expect(chips).toHaveCount(3);
            for (let index = 0; index < 3; index++) {
                const chip = await box(chips.nth(index));
                expect(sameRow(track, chip), `chip ${index} is on the switch's row`).toBe(true);
                expect(chip.width).toBeGreaterThanOrEqual(43.9);
                expect(chip.height).toBeGreaterThanOrEqual(43.9);
                expect(chip.x).toBeGreaterThanOrEqual(0);
                expect(chip.x + chip.width).toBeLessThanOrEqual(PHONE.width);
            }
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        });
    });
}

// Issue #128: on a phone only the selected option shows its label, and "Popular" and "Trending" differ in length. The switch used to be as
// wide as the selected label, so the centred group (switch and chips) slid sideways by a few pixels when the other option was picked.
for (const [language, names] of [['en', { popular: 'Popular', trending: 'Trending' }], ['ar', { popular: 'الشائعة', trending: 'الرائجة' }], ['de', { popular: 'Beliebt', trending: 'Angesagt' }]] as const) {
    for (const width of [390, 360]) {
        for (const calm of ['0', '1']) {
            test(`the switch and the chips stay put when the other option is picked (${language}, ${width} px, calm ${calm})`, async ({ page }) => {
                await page.addInitScript(([lang, mode]) => {
                    localStorage.setItem('language', lang);
                    localStorage.setItem('calmMode', mode);
                }, [language, calm]);
                // Not home(): the invented shows keep their English names only in some languages, so wait for the toolbar itself
                await page.setViewportSize({ width, height: 844 });
                await page.goto('./');
                const track = page.locator('.show-type-switch');
                await expect(track).toBeVisible();
                await settled(page);
                const chips = page.locator('.show-filters .filter-chip');
                await expect(chips).toHaveCount(3);
                const measure = async () => {
                    const edges = [await box(track)];
                    for (let index = 0; index < 3; index++) { edges.push(await box(chips.nth(index))); }
                    return edges.map(({ x, width: w }) => ({ x, w }));
                };
                const expectSame = (a: { x: number; w: number }[], b: { x: number; w: number }[]) => {
                    a.forEach((edge, index) => {
                        expect(Math.abs(edge.x - b[index].x), `element ${index} moved sideways`).toBeLessThanOrEqual(1);
                        expect(Math.abs(edge.w - b[index].w), `element ${index} changed width`).toBeLessThanOrEqual(1);
                    });
                };

                const trending = switchButton(page, names.trending);
                const popular = switchButton(page, names.popular);
                await expect(trending).toHaveAttribute('aria-pressed', 'true');
                await expect.poll(() => labelWidth(trending)).toBeGreaterThan(30);
                const before = await measure();

                // Sample the group while the label animates, too
                const during: { x: number; w: number }[][] = [];
                await popular.click();
                for (let sample = 0; sample < 8; sample++) { during.push(await measure()); }
                await expect.poll(() => labelWidth(popular)).toBeGreaterThan(30);
                await expect.poll(() => labelWidth(trending)).toBe(0);
                await settled(page);
                expectSame(before, await measure());
                for (const frame of during) { expectSame(before, frame); }

                // And back
                await trending.click();
                await expect.poll(() => labelWidth(trending)).toBeGreaterThan(30);
                await expect.poll(() => labelWidth(popular)).toBe(0);
                await settled(page);
                expectSame(before, await measure());
            });
        }
    }
}

test.describe('the filter chips', () => {
    test('are icons on a phone but keep their names, and still filter', async ({ page }) => {
        await home(page, PHONE);
        const country = page.getByRole('button', { name: 'Country', exact: true });
        const genres = page.getByRole('button', { name: 'Genres', exact: true });
        await expect(page.getByRole('button', { name: 'Language', exact: true })).toBeVisible();
        // No visible text: the name is there for screen readers (and as the tooltip), the icon is what shows
        await expect(country).toHaveAttribute('title', 'Country');
        expect((await box(country.locator('.filter-chip-text'))).width).toBeLessThanOrEqual(1);
        await expect(country.locator('.filter-chip-icon')).toBeVisible();

        await genres.click();
        const popover = page.locator('.filter-popover');
        await expect(popover.getByRole('heading', { name: 'Genres' })).toBeVisible();
        await popover.getByRole('checkbox', { name: 'Drama' }).click();
        await popover.getByRole('button', { name: 'Apply' }).click();
        await expect(popover).toBeHidden();

        // The list is filtered, and the chip shows how many are selected, still inside the screen
        await expect(page.getByRole('link', { name: MOONLIT })).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Genres 1 selected' })).toBeVisible();
        const badge = await box(page.locator('.show-filters .filter-chip-count'));
        expect(badge.x + badge.width).toBeLessThanOrEqual(PHONE.width);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test('keep their text, beside the switch in one row, while it fits (tablet width)', async ({ page }) => {
        await home(page, { width: 1000, height: 800 });
        const track = await box(page.locator('.show-type-switch'));
        for (const name of ['Country', 'Language', 'Genres']) {
            const chip = page.getByRole('button', { name, exact: true });
            expect(sameRow(track, await box(chip)), `${name} is on the switch's row`).toBe(true);
            expect((await box(chip.locator('.filter-chip-text'))).width, `${name} shows its text`).toBeGreaterThan(30);
            await expect(chip.locator('.filter-chip-icon')).toBeHidden();
        }
        // Both labels of the switch show on anything wider than a phone
        expect(await labelWidth(switchButton(page, 'Popular'))).toBeGreaterThan(30);
        expect(await labelWidth(switchButton(page, 'Trending'))).toBeGreaterThan(30);
    });

    test('turn into icons, still in one row, when the text no longer fits (768 px)', async ({ page }) => {
        await home(page, { width: 768, height: 900 });
        const track = await box(page.locator('.show-type-switch'));
        for (const name of ['Country', 'Language', 'Genres']) {
            const chip = page.getByRole('button', { name, exact: true });
            expect(sameRow(track, await box(chip)), `${name} is on the switch's row`).toBe(true);
            await expect(chip.locator('.filter-chip-icon')).toBeVisible();
        }
        // The switch keeps both labels here: only a phone drops one
        expect(await labelWidth(switchButton(page, 'Popular'))).toBeGreaterThan(30);
    });

    test('are unchanged on a wide screen: text, to the right of the centred switch', async ({ page }) => {
        await home(page, { width: 1440, height: 900 });
        const track = await box(page.locator('.show-type-switch'));
        const country = page.getByRole('button', { name: 'Country', exact: true });
        const chip = await box(country);
        expect(sameRow(track, chip)).toBe(true);
        expect(chip.x).toBeGreaterThan(track.x + track.width);
        expect(Math.abs(track.x + track.width / 2 - 1440 / 2)).toBeLessThan(2);
        await expect(country.locator('.filter-chip-icon')).toBeHidden();
    });
});

test.describe('Calm mode', () => {
    const labelTransition = (page: Page) => page.locator('.show-type-label').first().evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));

    test('the label of the switch opens with an animation, and with none in Calm mode', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '0'));
        await home(page, PHONE);
        expect(await labelTransition(page)).toBeGreaterThan(0.1);
    });

    test('the label of the switch just appears in Calm mode', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
        await home(page, PHONE);
        expect(await labelTransition(page)).toBeLessThan(0.001);
        await switchButton(page, 'Popular').click();
        await expect.poll(() => labelWidth(switchButton(page, 'Popular'))).toBeGreaterThan(30);
        await expectThumbUnder(page, switchButton(page, 'Popular'));
    });
});

test.describe('the search page filter bar', () => {
    test('is icons on a phone, with the same names, and still filters', async ({ page }) => {
        await page.setViewportSize(PHONE);
        await page.goto('search?q=e');
        const bar = page.locator('.search-filters');
        await expect(bar).toBeVisible();
        await settled(page);
        const chips = bar.locator('.filter-chip:not(.choice-chip)');
        await expect(chips).toHaveCount(3);
        const tops = new Set<number>();
        for (const [index, name] of ['Genres', 'Decade', 'Language'].entries()) {
            const chip = chips.nth(index);
            await expect(chip).toHaveAccessibleName(name);
            await expect(chip.locator('.filter-chip-icon')).toBeVisible();
            const { width, height, y } = await box(chip);
            expect(width).toBeGreaterThanOrEqual(43.9);
            expect(height).toBeGreaterThanOrEqual(43.9);
            tops.add(Math.round(y));
        }
        // Rating and Sort are icons too, with the same names (and one row with the chips: see search-panels.spec.ts)
        for (const name of [/^Rating/, /^Sort/]) {
            const button = bar.getByRole('button', { name });
            await expect(button).toBeVisible();
            expect((await box(button.locator('.filter-chip-text'))).width).toBeLessThanOrEqual(1);
            tops.add(Math.round((await box(button)).y));
        }
        expect(tops.size, 'the five buttons share a row').toBe(1);
        // Before: Filter label, three chips and two selects took four rows at this width; now it is one row (the count of results is under it)
        expect((await box(bar)).height).toBeLessThan(90);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

        await chips.nth(0).click();
        await page.locator('.filter-popover').getByRole('checkbox', { name: 'Comedy' }).click();
        await page.locator('.filter-popover').getByRole('button', { name: 'Apply' }).click();
        await expect(page.getByText('1 of 3 shown')).toBeVisible();
    });

    test('keeps its text on a wide screen', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto('search?q=e');
        const genres = page.locator('.search-filters .filter-chip').first();
        await expect(genres).toBeVisible();
        await settled(page);
        expect((await box(genres.locator('.filter-chip-text'))).width).toBeGreaterThan(30);
        await expect(genres.locator('.filter-chip-icon')).toBeHidden();
        await expect(page.locator('.search-filters .show-filters-label')).toBeVisible();
    });
});
