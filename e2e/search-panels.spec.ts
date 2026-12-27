import fs from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { expectNoViolations, settled } from './support/axe';
import { expect, test } from './support/test';

// Issue #90: on the search results page, Rating and Sort are panels like the other filters (not the system's select menus), and on a
// phone the whole filter bar (the three list chips, Rating, Sort and Clear) is one row of icons.
// In the snapshot the ratings are Lighthouse Keepers 7.2, Moonlit Bakery 8.1 and Silent Harbor 6.4; the best match order is that of the popularity.

const messages = (code: string): Record<string, string> => JSON.parse(fs.readFileSync(new URL(`../src/i18n/messages/${code}.json`, import.meta.url), 'utf8'));
// While a menu is open it is portalled to the end of <body>, outside any landmark, which axe's `region` rule flags (the language menu is scanned the same way)
const MENU_RULES = ['region'];
const NAMES = /Lighthouse Keepers|Moonlit Bakery|Silent Harbor/;

async function openSearch(page: Page, viewport?: { width: number; height: number }) {
    if (viewport) { await page.setViewportSize(viewport); }
    await page.goto('search?q=e');
    await expect(page.locator('.search-filters')).toBeVisible();
    await expect(page.getByText('3 shown')).toBeVisible();
    await settled(page); // the bar rises in when the page opens: measure once it stopped moving
}

const bar = (page: Page) => page.locator('.search-filters');
const chip = (page: Page, name: RegExp | string) => bar(page).getByRole('button', { name });
const ratingChip = (page: Page) => chip(page, /^Rating/);
const sortChip = (page: Page) => chip(page, /^Sort/);
const menu = (page: Page) => page.getByRole('menu');
const option = (page: Page, name: string) => menu(page).getByRole('menuitemradio', { name, exact: true });
/** Chooses a row of the panel that is open, and waits for the panel to close (it fades out). The tests of issue #127 below are the ones that do not wait */
async function choose(page: Page, name: string) {
    await option(page, name).click();
    await expect(menu(page)).toHaveCount(0);
}
/** The shows in the order of the list */
const order = async (page: Page) => (await page.locator('.searched-tv-show-list-item').allInnerTexts()).map((text) => text.match(NAMES)?.[0]);
const box = async (locator: Locator) => (await locator.boundingBox())!;

test.describe('Rating', () => {
    test('is a panel of minimum ratings, one chosen at a time, that filters the results', async ({ page }) => {
        await openSearch(page);
        const button = ratingChip(page);
        await expect(button).toHaveAccessibleName('Rating: Any');
        await expect(button).not.toHaveAttribute('data-active', 'true');
        // Not the system's select any more
        await expect(page.getByRole('combobox')).toHaveCount(0);
        await expect(page.locator('select')).toHaveCount(0);

        await button.click();
        await expect(menu(page)).toBeVisible();
        await expect(menu(page)).toHaveAccessibleName(/Rating/);
        await expect(menu(page).getByRole('menuitemradio')).toHaveText(['Any', '6+', '7+', '8+']);
        await expect(option(page, 'Any')).toHaveAttribute('aria-checked', 'true');
        await expect(option(page, '7+')).toHaveAttribute('aria-checked', 'false');

        await choose(page, '7+');
        await expect(menu(page)).toBeHidden();
        await expect(button).toBeFocused(); // the focus is back on the button
        await expect(button).toHaveAccessibleName('Rating: 7+');
        await expect(button).toHaveAttribute('data-active', 'true');
        await expect(page.getByText('2 of 3 shown')).toBeVisible();
        expect(await order(page)).toEqual(['Lighthouse Keepers', 'Moonlit Bakery']);

        // The panel opens on the choice that is made, and another choice replaces it
        await button.click();
        await expect(option(page, '7+')).toHaveAttribute('aria-checked', 'true');
        await expect(option(page, 'Any')).toHaveAttribute('aria-checked', 'false');
        await choose(page, '8+');
        await expect(button).toHaveAccessibleName('Rating: 8+');
        await expect(page.getByText('1 of 3 shown')).toBeVisible();
        expect(await order(page)).toEqual(['Moonlit Bakery']);
    });

    test('Clear brings it back to Any', async ({ page }) => {
        await openSearch(page);
        await expect(page.getByRole('button', { name: 'Clear', exact: true })).toHaveCount(0);
        await ratingChip(page).click();
        await choose(page, '8+');
        await expect(page.getByText('1 of 3 shown')).toBeVisible();
        await page.getByRole('button', { name: 'Clear', exact: true }).click();
        await expect(ratingChip(page)).toHaveAccessibleName('Rating: Any');
        await expect(ratingChip(page)).not.toHaveAttribute('data-active', 'true');
        await expect(page.getByText('3 shown')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Clear', exact: true })).toHaveCount(0);
    });

    test('Clear resets the other filters and the sort order together with it', async ({ page }) => {
        await openSearch(page);
        await chip(page, /^Genres/).click();
        await page.locator('.filter-popover').getByRole('checkbox', { name: 'Comedy' }).click();
        await page.locator('.filter-popover').getByRole('button', { name: 'Apply' }).click();
        await ratingChip(page).click();
        await choose(page, '8+');
        await expect(page.getByText('1 of 3 shown')).toBeVisible();
        await sortChip(page).click();
        await choose(page, 'Newest');
        await page.getByRole('button', { name: 'Clear', exact: true }).click();
        await expect(page.getByText('3 shown')).toBeVisible();
        await expect(sortChip(page)).toHaveAccessibleName('Sort: Best match');
    });
});

test.describe('Sort', () => {
    test('is a panel of Best match, Highest rated and Newest that reorders the results', async ({ page }) => {
        await openSearch(page);
        const button = sortChip(page);
        await expect(button).toHaveAccessibleName('Sort: Best match');
        await expect(button).not.toHaveAttribute('data-active', 'true');
        expect(await order(page)).toEqual(['Lighthouse Keepers', 'Moonlit Bakery', 'Silent Harbor']);

        await button.click();
        await expect(menu(page).getByRole('menuitemradio')).toHaveText(['Best match', 'Highest rated', 'Newest']);
        await expect(option(page, 'Best match')).toHaveAttribute('aria-checked', 'true');
        await choose(page, 'Highest rated');
        await expect(menu(page)).toBeHidden();
        await expect(button).toBeFocused();
        await expect(button).toHaveAccessibleName('Sort: Highest rated');
        await expect(button).toHaveAttribute('data-active', 'true');
        expect(await order(page)).toEqual(['Moonlit Bakery', 'Lighthouse Keepers', 'Silent Harbor']);
        // Sorting only reorders: nothing is hidden
        await expect(page.getByText('3 shown')).toBeVisible();

        await button.click();
        await choose(page, 'Newest');
        await expect(button).toHaveAccessibleName('Sort: Newest');
        expect(await order(page)).toEqual(['Lighthouse Keepers', 'Moonlit Bakery', 'Silent Harbor']);
        await button.click();
        await choose(page, 'Highest rated');

        // Clear puts the order back too, although the sort hides nothing
        await page.getByRole('button', { name: 'Clear', exact: true }).click();
        await expect(button).toHaveAccessibleName('Sort: Best match');
        await expect(button).not.toHaveAttribute('data-active', 'true');
        expect(await order(page)).toEqual(['Lighthouse Keepers', 'Moonlit Bakery', 'Silent Harbor']);
        await expect(page.getByRole('button', { name: 'Clear', exact: true })).toHaveCount(0);
    });
});

test.describe('keyboard', () => {
    test('Enter opens the panel, the arrow keys move, Enter chooses and the focus returns to the button', async ({ page }) => {
        await openSearch(page);
        const button = ratingChip(page);
        await button.focus();
        await page.keyboard.press('Enter');
        await expect(menu(page)).toBeVisible();
        await page.keyboard.press('End');
        await expect(option(page, '8+')).toBeFocused();
        await page.keyboard.press('ArrowUp');
        await expect(option(page, '7+')).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(menu(page)).toBeHidden();
        await expect(button).toBeFocused();
        await expect(button).toHaveAccessibleName('Rating: 7+');
        await expect(page.getByText('2 of 3 shown')).toBeVisible();
    });

    test('Escape closes the panel, changes nothing and returns the focus to the button', async ({ page }) => {
        await openSearch(page);
        const button = sortChip(page);
        await button.focus();
        await page.keyboard.press('ArrowDown');
        await expect(menu(page)).toBeVisible();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Escape');
        await expect(menu(page)).toBeHidden();
        await expect(button).toBeFocused();
        await expect(button).toHaveAccessibleName('Sort: Best match');
        expect(await order(page)).toEqual(['Lighthouse Keepers', 'Moonlit Bakery', 'Silent Harbor']);
    });

    test('typing the start of a choice moves to it', async ({ page }) => {
        await openSearch(page);
        await sortChip(page).focus();
        await page.keyboard.press('Enter');
        await page.keyboard.type('n');
        await expect(option(page, 'Newest')).toBeFocused();
    });
});

test.describe('the panel', () => {
    test('has no accessibility violations, open (Rating and Sort)', async ({ page }) => {
        await openSearch(page);
        for (const button of [ratingChip(page), sortChip(page)]) {
            await button.click();
            await expect(menu(page)).toBeVisible();
            await expectNoViolations(page, MENU_RULES);
            await page.keyboard.press('Escape');
            await expect(menu(page)).toHaveCount(0);
        }
        // And with a choice made: the button is lit and the Clear button is there
        await ratingChip(page).click();
        await choose(page, '7+');
        await sortChip(page).click();
        await choose(page, 'Newest');
        await expect(menu(page)).toHaveCount(0);
        await expectNoViolations(page);
    });

    test('keeps its rows at least 44 px tall and inside the screen', async ({ page }) => {
        await openSearch(page, { width: 360, height: 640 });
        for (const button of [ratingChip(page), sortChip(page)]) {
            await button.click();
            await expect(menu(page)).toBeVisible();
            await settled(page);
            const panel = await box(menu(page));
            expect(panel.x).toBeGreaterThanOrEqual(0);
            expect(panel.x + panel.width).toBeLessThanOrEqual(360);
            expect(panel.y + panel.height).toBeLessThanOrEqual(640);
            for (const row of await menu(page).getByRole('menuitemradio').all()) {
                expect((await box(row)).height).toBeGreaterThanOrEqual(43.9);
            }
            await page.keyboard.press('Escape');
            await expect(menu(page)).toHaveCount(0);
        }
    });

    test('opens with no animation in Calm mode', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
        await openSearch(page);
        await ratingChip(page).click();
        await expect(menu(page)).toBeVisible();
        expect(await menu(page).evaluate((el) => parseFloat(getComputedStyle(el).animationDuration))).toBeLessThan(0.001);
    });
});

for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 740 }]) {
    test.describe(`the bar at ${viewport.width} px`, () => {
        test('is one row of icon buttons, each at least 44 px, that does not scroll sideways', async ({ page }) => {
            await openSearch(page, viewport);
            // Everything set, so Clear is there too: the most the bar can hold
            await ratingChip(page).click();
            await choose(page, '7+');
            await sortChip(page).click();
            await choose(page, 'Newest');
            await settled(page);

            const buttons = bar(page).getByRole('button');
            await expect(buttons).toHaveCount(6); // Genres, Decade, Language, Rating, Sort, Clear
            const centres = new Set<number>();
            for (const button of await buttons.all()) {
                const { x, y, width, height } = await box(button);
                expect(width).toBeGreaterThanOrEqual(43.9);
                expect(height).toBeGreaterThanOrEqual(43.9);
                expect(x).toBeGreaterThanOrEqual(0);
                expect(x + width).toBeLessThanOrEqual(viewport.width);
                centres.add(Math.round(y + height / 2));
            }
            expect(centres.size, `one row (the buttons' vertical centres: ${[...centres]})`).toBe(1);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

            // The text is not on show but is the name, and the choice is a short badge on the icon
            await expect(ratingChip(page)).toHaveAccessibleName('Rating: 7+');
            await expect(sortChip(page)).toHaveAccessibleName('Sort: Newest');
            await expect(ratingChip(page)).toHaveAttribute('title', 'Rating: 7+');
            expect((await box(ratingChip(page).locator('.filter-chip-text'))).width).toBeLessThanOrEqual(1);
            await expect(ratingChip(page).locator('.choice-chip-badge')).toHaveText('7+');
            await expect(sortChip(page).locator('.choice-chip-badge')).toHaveText('New');
            await expect(ratingChip(page).locator('.filter-chip-icon')).toBeVisible();
        });

        test('is one row with the choices still at their defaults, and the badges stay away then', async ({ page }) => {
            await openSearch(page, viewport);
            const buttons = bar(page).getByRole('button');
            await expect(buttons).toHaveCount(5);
            const centres = new Set<number>();
            for (const button of await buttons.all()) { const { y, height } = await box(button); centres.add(Math.round(y + height / 2)); }
            expect(centres.size).toBe(1);
            await expect(bar(page).locator('.choice-chip-badge')).toHaveCount(0);
        });
    });
}

// Issue #127: after a row is chosen the panel fades out for ~150 ms. A tap on a chip during the fade used to be lost (the focus went back
// to the old button when the fade ended, and that closed the panel just opened). These tests do NOT wait for the old panel to go.
test.describe('a tap straight after choosing a row (issue #127)', () => {
    test('on the other chip opens its panel at once and keeps it open', async ({ page, isMobile }) => {
        await openSearch(page);
        const tap = (locator: Locator) => (isMobile ? locator.tap() : locator.click());
        await tap(ratingChip(page));
        await tap(option(page, '7+'));
        await tap(sortChip(page)); // no wait: the Rating panel is still fading out
        await expect(menu(page).getByRole('menuitemradio', { name: 'Newest', exact: true })).toBeVisible();
        // Past the end of the fade (and the focus handover that comes with it) the Sort panel is still there, and the focus is in it
        await page.waitForTimeout(600);
        await expect(menu(page)).toHaveCount(1);
        await expect(menu(page)).toHaveAccessibleName(/Sort/);
        await expect(menu(page)).toBeVisible();
        await expect(ratingChip(page)).toHaveAccessibleName('Rating: 7+');
        await tap(option(page, 'Newest'));
        await expect(sortChip(page)).toHaveAccessibleName('Sort: Newest');
    });

    test('on the same chip opens its panel again', async ({ page, isMobile }) => {
        await openSearch(page);
        const tap = (locator: Locator) => (isMobile ? locator.tap() : locator.click());
        await tap(ratingChip(page));
        await tap(option(page, '7+'));
        await tap(ratingChip(page));
        await page.waitForTimeout(600);
        await expect(menu(page)).toHaveAccessibleName(/Rating/);
        await expect(option(page, '7+')).toHaveAttribute('aria-checked', 'true');
    });

    test('Escape still gives the focus back to the button', async ({ page }) => {
        await openSearch(page);
        await ratingChip(page).click();
        await expect(menu(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(menu(page)).toHaveCount(0);
        await expect(ratingChip(page)).toBeFocused();
    });
});

test.describe('the bar on a phone (the Pixel 7 profile)', () => {
    test('is one row with 44 px buttons', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'phone profile only');
        await openSearch(page);
        await ratingChip(page).tap();
        await option(page, '6+').tap();
        await expect(ratingChip(page)).toHaveAccessibleName('Rating: 6+');
        const centres = new Set<number>();
        for (const button of await bar(page).getByRole('button').all()) {
            const { y, width, height } = await box(button);
            expect(width).toBeGreaterThanOrEqual(43.9);
            expect(height).toBeGreaterThanOrEqual(43.9);
            centres.add(Math.round(y + height / 2));
        }
        expect(centres.size).toBe(1);
    });
});

test.describe('on a wide screen', () => {
    test('Rating and Sort show their name and choice as text, in the row of the other chips', async ({ page }) => {
        await openSearch(page, { width: 1440, height: 900 });
        const [genres, rating, sort] = [chip(page, /^Genres/), ratingChip(page), sortChip(page)];
        for (const button of [rating, sort]) {
            expect((await box(button)).y + (await box(button)).height / 2).toBeCloseTo((await box(genres)).y + (await box(genres)).height / 2, 0);
            await expect(button.locator('.filter-chip-icon')).toBeHidden();
            await expect(button.locator('.filter-chip-chevron')).toBeVisible();
        }
        await expect(rating).toContainText('Rating: Any');
        await expect(sort).toContainText('Sort: Best match');
        expect((await box(rating.locator('.filter-chip-text'))).width).toBeGreaterThan(60);
        await expect(page.locator('.search-filters .show-filters-label')).toBeVisible();
    });

    test('the panel opens under its button', async ({ page }) => {
        await openSearch(page, { width: 1440, height: 900 });
        await sortChip(page).click();
        await expect(menu(page)).toBeVisible();
        await settled(page);
        const [button, panel] = [await box(sortChip(page)), await box(menu(page))];
        expect(panel.y).toBeGreaterThan(button.y + button.height);
        expect(Math.abs(panel.x - button.x)).toBeLessThan(button.width);
    });
});

test.describe('Arabic', () => {
    test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('language', 'ar')); });
    const ar = messages('ar');

    test('mirrors the bar and the panel, and uses the Arabic names', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('search?q=e');
        await expect(bar(page)).toBeVisible();
        await settled(page);
        expect(await page.evaluate(() => document.documentElement.dir)).toBe('rtl');
        const rating = bar(page).getByRole('button', { name: `${ar['searchResults.rating']}: ${ar['searchResults.any']}` });
        const sort = bar(page).locator('.choice-chip').nth(1);
        await expect(sort).toHaveAccessibleName(`${ar['searchResults.sort']}: ${ar['searchResults.sortRelevance']}`);
        await expect(rating).toBeVisible();
        // The first chip (Genres) is at the right in a right-to-left page, so Rating is to its left, and Sort to the left of Rating
        const genres = await box(bar(page).getByRole('button').first());
        expect((await box(rating)).x).toBeLessThan(genres.x);
        expect((await box(sort)).x).toBeLessThan((await box(rating)).x);

        await sort.click();
        await expect(menu(page)).toBeVisible();
        await expect(menu(page).getByRole('menuitemradio')).toHaveText([ar['searchResults.sortRelevance'], ar['searchResults.sortRating'], ar['searchResults.sortNewest']]);
        const panel = await box(menu(page));
        expect(panel.x).toBeGreaterThanOrEqual(0);
        expect(panel.x + panel.width).toBeLessThanOrEqual(390);
        // The radio mark is at the right, where a line starts
        const row = await box(menu(page).getByRole('menuitemradio').first());
        const mark = await box(menu(page).locator('.choice-option-radio').first());
        expect(mark.x + mark.width).toBeGreaterThan(row.x + row.width / 2);

        await menu(page).getByRole('menuitemradio').nth(2).click();
        await expect(sort).toHaveAccessibleName(`${ar['searchResults.sort']}: ${ar['searchResults.sortNewest']}`);
        await expectNoViolations(page, MENU_RULES);
    });
});

test.describe('German', () => {
    test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('language', 'de')); });
    const de = messages('de');

    test('uses the German names on the buttons and in the panels, on a wide screen and a phone', async ({ page }) => {
        for (const viewport of [{ width: 1440, height: 900 }, { width: 360, height: 740 }]) {
            await page.setViewportSize(viewport);
            await page.goto('search?q=e');
            await expect(bar(page)).toBeVisible();
            await settled(page);
            const rating = bar(page).getByRole('button', { name: `${de['searchResults.rating']}: ${de['searchResults.any']}` });
            const sort = bar(page).locator('.choice-chip').nth(1);
            await expect(sort).toHaveAccessibleName(`${de['searchResults.sort']}: ${de['searchResults.sortRelevance']}`);
            await expect(rating).toBeVisible();
            await sort.click();
            await expect(menu(page).getByRole('menuitemradio')).toHaveText([de['searchResults.sortRelevance'], de['searchResults.sortRating'], de['searchResults.sortNewest']]);
            await menu(page).getByRole('menuitemradio', { name: de['searchResults.sortNewest'], exact: true }).click();
            await expect(sort).toHaveAccessibleName(`${de['searchResults.sort']}: ${de['searchResults.sortNewest']}`);
        }
    });
});
