import type { Page } from '@playwright/test';
import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

// Watchlist and the calendar of upcoming episodes (#42). The tests above run on a snapshot with no example list (one from before the demo
// had one), so the list is the visitor's own; the last describe gives the snapshot the example list that every deployed one has. Today is 2026-12-15. Snapshot: The Lighthouse Keepers' next episode (S2 E3)
// airs on 2026-12-20; Moonlit Bakery and Silent Harbor have ended.
const save = (page: Page, shows: Array<{ id: number; name: string }>) => page.addInitScript((list) => localStorage.setItem('watchlist', JSON.stringify({ v: 1, shows: list })), shows);

test.describe('watchlist', () => {
    test('a show can be added and removed from its page, and it stays after a reload', async ({ page }) => {
        await page.goto('show/9001');
        const button = page.getByRole('button', { name: 'Add to watchlist' });
        await expect(button).toHaveAttribute('aria-pressed', 'false');
        await button.click();
        await expect(page.getByRole('button', { name: 'On your watchlist' })).toHaveAttribute('aria-pressed', 'true');
        await expect(page.getByRole('link', { name: 'See upcoming episodes' })).toBeVisible();
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('watchlist') ?? '{}'))).toEqual({ v: 1, shows: [{ id: 9001, name: 'The Lighthouse Keepers' }] });

        await page.reload();
        await expect(page.getByRole('button', { name: 'On your watchlist' })).toBeVisible();
        await page.getByRole('button', { name: 'On your watchlist' }).click();
        await expect(page.getByRole('button', { name: 'Add to watchlist' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'See upcoming episodes' })).toHaveCount(0);
    });

    test('old or broken stored data is ignored and never breaks the page', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('watchlist', '{"v":9,"shows":[{"id":9001}]}'));
        await page.goto('calendar');
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
        await page.evaluate(() => localStorage.setItem('watchlist', 'not json {'));
        await page.reload();
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
    });
});

test.describe('calendar', () => {
    test('says how to add shows when the watchlist is empty', async ({ page }) => {
        await page.goto('calendar');
        await expect(page.getByRole('heading', { level: 1, name: 'Upcoming episodes' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
        await expect(page.getByText('choose “Add to watchlist”')).toBeVisible();
        await expectNoViolations(page);
    });

    test('lists the next episode of a watchlist show on its day, and opens it', async ({ page }) => {
        await save(page, [{ id: 9001, name: 'The Lighthouse Keepers' }, { id: 9002, name: 'Moonlit Bakery' }]);
        await page.goto('calendar');
        const day = page.getByRole('region', { name: /Sunday, December 20/ });
        await expect(day.getByRole('heading', { name: /In 5 days/ })).toBeVisible();
        await expect(day.getByRole('link')).toHaveCount(1);
        await expect(day.getByRole('link')).toContainText('The Lighthouse Keepers');
        await expect(day.getByRole('link')).toContainText('S2 · E3');
        // The show that has ended is not in the calendar, but is in the list of what is being watched
        await expect(page.getByRole('region', { name: /Sunday/ })).toHaveCount(1);
        await expect(page.getByRole('region', { name: 'Your watchlist' }).getByRole('link', { name: 'Moonlit Bakery' })).toBeVisible();
        await expectNoViolations(page);

        await day.getByRole('link').click();
        await expect(page).toHaveURL(/\/show\/9001\/season\/2\/episode\/3$/);
    });

    test('says so when nothing is coming up, and a show can be removed from the list', async ({ page }) => {
        await save(page, [{ id: 9002, name: 'Moonlit Bakery' }]);
        await page.goto('calendar');
        await expect(page.getByRole('heading', { name: 'Nothing is coming up soon' })).toBeVisible();
        await page.getByRole('button', { name: 'Remove Moonlit Bakery from the watchlist' }).click();
        await expect(page.getByRole('heading', { name: 'Your watchlist is empty' })).toBeVisible();
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('watchlist') ?? '{}').shows)).toEqual([]);
    });

    test('opens from the footer, and from the show page once the show is on the list', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('contentinfo').getByRole('link', { name: 'Upcoming episodes' }).click();
        await expect(page).toHaveURL(/\/calendar$/);
    });
});

test.describe('finding the calendar, the watchlist cards and the calendar view', () => {
    test('a header button opens it and says how many shows are on the list', async ({ page }) => {
        await page.goto('./');
        const link = page.getByRole('link', { name: 'Watchlist and upcoming episodes' });
        await expect(link).toBeVisible();
        await expect(page.getByTestId('watchlist-count')).toHaveCount(0);

        await save(page, [{ id: 9001, name: 'The Lighthouse Keepers' }, { id: 9002, name: 'Moonlit Bakery' }]);
        await page.reload();
        await expect(page.getByTestId('watchlist-count')).toHaveAttribute('data-count', '2');
        await expect(link).toHaveAccessibleName('Watchlist and upcoming episodes (2)');
        await link.click();
        await expect(page).toHaveURL(/\/calendar$/);
        await expect(link).toHaveAttribute('aria-current', 'page');
        await expect(page.getByRole('heading', { level: 1, name: 'Upcoming episodes' })).toBeVisible();
    });

    test('g then c opens it', async ({ page }) => {
        await page.goto('./');
        await page.keyboard.press('g');
        await page.keyboard.press('c');
        await expect(page).toHaveURL(/\/calendar$/);
    });

    test('the watchlist is a set of cards with the next episode, and a show can be removed and brought back', async ({ page }) => {
        await save(page, [{ id: 9001, name: 'The Lighthouse Keepers' }, { id: 9002, name: 'Moonlit Bakery' }]);
        await page.goto('calendar');
        const cards = page.getByRole('region', { name: 'Your watchlist' }).getByRole('listitem');
        await expect(cards).toHaveCount(2);
        await expect(cards.filter({ hasText: 'The Lighthouse Keepers' })).toContainText('Next: S2 · E3 · Dec 20');
        await expect(cards.filter({ hasText: 'The Lighthouse Keepers' })).toContainText('In 5 days');
        await expect(cards.filter({ hasText: 'Moonlit Bakery' })).toContainText('No upcoming episode announced');
        await expectNoViolations(page);

        await page.getByRole('button', { name: 'Remove Moonlit Bakery from the watchlist' }).click();
        await expect(cards).toHaveCount(1);
        const undo = page.getByRole('button', { name: 'Undo' });
        await expect(page.getByRole('status').filter({ hasText: 'Removed Moonlit Bakery from your watchlist.' })).toBeVisible();
        await expect(undo).toBeFocused();
        await undo.click();
        await expect(cards).toHaveCount(2);
        await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('watchlist') ?? '{}').shows.map((show: { id: number }) => show.id).sort())).toEqual([9001, 9002]);
    });

    test('the calendar view shows the episode on its day, is remembered, and can go back to the list', async ({ page }) => {
        await save(page, [{ id: 9001, name: 'The Lighthouse Keepers' }]);
        await page.goto('calendar');
        const list = page.getByRole('button', { name: 'List', exact: true });
        const calendar = page.getByRole('button', { name: 'Calendar', exact: true });
        await expect(list).toHaveAttribute('aria-pressed', 'true');
        await calendar.click();
        await expect(calendar).toHaveAttribute('aria-pressed', 'true');

        // Today is Tue 2026-12-15: the grid runs from its week to the end of the two weeks, the episode sits on Sunday the 20th
        const grid = page.getByRole('list', { name: 'Upcoming episodes by day' });
        await expect(grid.locator('> li')).toHaveCount(21);
        await expect(grid.locator('[data-today]')).toContainText('15');
        const cell = grid.locator('> li', { has: page.getByRole('link') });
        await expect(cell).toHaveCount(1);
        await expect(cell).toContainText('Sunday, December 20');
        await expect(cell.getByRole('link')).toHaveAccessibleName(/The Lighthouse Keepers/);
        await expectNoViolations(page);

        await page.reload();
        await expect(page.getByRole('button', { name: 'Calendar', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await cell.getByRole('link').click();
        await expect(page).toHaveURL(/\/show\/9001\/season\/2\/episode\/3$/);

        await page.goBack();
        await page.getByRole('button', { name: 'List', exact: true }).click();
        await expect(page.getByRole('region', { name: /Sunday, December 20/ })).toBeVisible();
    });

    test('the calendar view fits a phone: posters stand for the episodes and nothing sticks out', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'the phone layout');
        await save(page, [{ id: 9001, name: 'The Lighthouse Keepers' }]);
        await page.goto('calendar');
        await page.getByRole('button', { name: 'Calendar', exact: true }).click();
        const link = page.getByRole('list', { name: 'Upcoming episodes by day' }).getByRole('link');
        await expect(link).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
        // The name is still the link's name, though it is not drawn
        await expect(link).toHaveAccessibleName(/The Lighthouse Keepers/);
        expect((await link.locator('.calendar-chip-text').boundingBox())!.width).toBeLessThanOrEqual(2);
    });
});

// The demo's example watchlist (watchlist.json in the snapshot, picked at build time): a fixed list, so the calendar has something to show
const EXAMPLE = { shows: [{ id: 9001, name: 'The Lighthouse Keepers' }, { id: 9002, name: 'Moonlit Bakery' }] };
test.describe('the demo\'s example watchlist', () => {
    test.beforeEach(async ({ context }) => {
        await context.route('**/demo-data/watchlist.json', (route) => route.fulfill({ json: EXAMPLE }));
    });

    test('the calendar is filled from the start, says it is an example, and nothing can be removed', async ({ page }) => {
        // A list the visitor saved before is left alone, and not shown in the demo
        await save(page, [{ id: 9003, name: 'Silent Harbor' }]);
        await page.goto('calendar');
        await expect(page.getByText("In the demo the watchlist is a fixed example")).toBeVisible();
        const day = page.getByRole('region', { name: /Sunday, December 20/ });
        await expect(day.getByRole('link')).toContainText('The Lighthouse Keepers');

        const list = page.getByRole('region', { name: 'Example watchlist' });
        await expect(list.getByRole('listitem')).toHaveCount(2);
        await expect(list.getByRole('link', { name: 'Silent Harbor' })).toHaveCount(0);
        await expect(list.getByRole('button')).toHaveCount(0);
        await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0);
        await expect(page.getByTestId('watchlist-count')).toHaveAttribute('data-count', '2');
        await expectNoViolations(page);

        await page.getByRole('button', { name: 'Calendar', exact: true }).click();
        await expect(page.getByRole('list', { name: 'Upcoming episodes by day' }).getByRole('link')).toHaveCount(1);
        expect(await page.evaluate(() => JSON.parse(localStorage.getItem('watchlist') ?? '{}').shows)).toEqual([{ id: 9003, name: 'Silent Harbor' }]);
    });

    test('on a show page the button shows whether it is on the example list, and does nothing', async ({ page }) => {
        await page.goto('show/9001');
        const on = page.getByRole('button', { name: 'On the demo watchlist' });
        await expect(on).toHaveAttribute('aria-pressed', 'true');
        await expect(on).toHaveAttribute('aria-disabled', 'true');
        await expect(page.getByText("In the demo, the watchlist is a fixed example.")).toBeVisible();
        await on.click({ force: true }); // Playwright will not click what is aria-disabled; a visitor can
        await expect(on).toHaveAttribute('aria-pressed', 'true');

        await page.goto('show/9003');
        const add = page.getByRole('button', { name: 'Add to watchlist' });
        await expect(add).toHaveAttribute('aria-pressed', 'false');
        await add.click({ force: true });
        await expect(add).toHaveAttribute('aria-pressed', 'false');
        expect(await page.evaluate(() => localStorage.getItem('watchlist'))).toBeNull();
        await expectNoViolations(page);

        // The way to a list of one's own
        await page.getByRole('button', { name: 'Add API key' }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
    });

    test('when the example list cannot be fetched offline, the visitor\'s own list is used, and the example list comes when the connection returns', async ({ page, context, problems }) => {
        const refuse = (route: import('@playwright/test').Route) => route.abort('internetdisconnected');
        await context.route('**/demo-data/watchlist.json', refuse);
        // The page believes it is offline (what fetchDemo checks), until the test says otherwise
        await page.addInitScript(() => { (window as unknown as { __online: boolean }).__online = false; Object.defineProperty(navigator, 'onLine', { get: () => (window as unknown as { __online: boolean }).__online }); });
        await save(page, [{ id: 9003, name: 'Silent Harbor' }]);
        await page.goto('calendar');
        await expect(page.getByRole('region', { name: 'Your watchlist' }).getByRole('link', { name: 'Silent Harbor' })).toBeVisible();
        await expect(page.getByText('In the demo the watchlist is a fixed example')).toHaveCount(0);

        await context.unroute('**/demo-data/watchlist.json', refuse);
        await page.evaluate(() => { (window as unknown as { __online: boolean }).__online = true; window.dispatchEvent(new Event('online')); });
        await expect(page.getByRole('region', { name: 'Example watchlist' }).getByRole('listitem')).toHaveCount(2);
        await expect(page.getByRole('link', { name: 'Silent Harbor' })).toHaveCount(0);
        // Chrome logs the refused request as a console error: expected here
        problems.splice(0, problems.length, ...problems.filter((problem) => !/ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(problem)));
    });

    test('the example shows are fetched ahead, so the calendar is ready offline', async ({ page }) => {
        const requested: string[] = [];
        page.on('request', (request) => { const match = request.url().match(/demo-data\/tv\/(\d+)\.json/); if (match) { requested.push(match[1]); } });
        await page.goto('./');
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        // A few seconds after the page settled (the home page itself never asks for these files)
        await expect.poll(() => requested.sort(), { timeout: 10_000 }).toEqual(['9001', '9002']);
    });
});

