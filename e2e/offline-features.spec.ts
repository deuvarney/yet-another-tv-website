import { type BrowserContext, type Page, type Route } from '@playwright/test';
import { expectNoViolations } from './support/axe';
import { expect, test } from './support/test';

// What still works with no connection, feature by feature (docs/offline-audit.md). The basics (app shell, a show opened
// before, the language of the snapshot, live answers) are in offline.spec.ts.
test.use({ serviceWorkers: 'allow' });

const OFFLINE_TITLE = "You're offline.";

/** Opens the site once with the worker in charge, so what is opened next is saved the way a visitor's browser would save it */
async function prime(page: Page) {
    await page.goto('./');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
}

/**
 * Cuts the connection. Snapshot files the worker has not saved fail the way they would for a real visitor (the tests' stand-in
 * server would otherwise keep answering them); the returned function brings the connection back.
 */
async function goOffline(context: BrowserContext) {
    const refuse = (route: Route) => route.abort('internetdisconnected');
    await context.route('**/demo-data/**', refuse);
    await context.setOffline(true);
    return async () => { await context.unroute('**/demo-data/**', refuse); await context.setOffline(false); };
}

/** Chrome logs every request that fails for lack of a connection as a console error: expected here, the page is meant to cope */
// (the next page of the list and the language's translations, which were never saved, are two such requests)
const ignoreOfflineErrors = (problems: string[]) => problems.splice(0, problems.length, ...problems.filter((problem) => !/ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(problem)));

test.describe('offline, feature by feature', () => {
    test('a show that was never opened says you are offline (not that it is missing from the demo), and opens when the connection is back', async ({ page, context, problems }) => {
        await prime(page);
        const comeBack = await goOffline(context);

        await page.goto('show/9002');
        const notice = page.getByRole('alert');
        await expect(notice.getByRole('heading', { name: OFFLINE_TITLE })).toBeVisible();
        await expect(page.getByText("That one isn't in the demo")).toHaveCount(0);
        // A way out, and no "add a key" button: a key would not help without a connection
        await expect(notice.getByRole('link', { name: 'Back to the demo' })).toBeVisible();
        await expect(notice.getByRole('button', { name: 'Add API key' })).toHaveCount(0);
        await expectNoViolations(page);

        // The page the visitor asked for loads by itself once the connection returns
        await comeBack();
        await expect(page.getByRole('heading', { name: 'Moonlit Bakery' })).toBeVisible();
        await expect(page.getByRole('alert')).toHaveCount(0);
        ignoreOfflineErrors(problems);
    });

    test('a show, season and episode opened before open again, with the cast and the crew', async ({ page, context, problems }) => {
        await prime(page);
        await page.goto('show/9001');
        await expect(page.getByText('Cleo Ventura')).toBeVisible();
        await page.goto('show/9001/season/1');
        await expect(page.getByText('The story of season 1.')).toBeVisible();
        await page.goto('show/9001/season/1/episode/2');
        await expect(page.getByText('What happens in episode 2 of season 1.')).toBeVisible();

        await goOffline(context);

        await page.goto('show/9001');
        await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible();
        await expect(page.getByText('Cleo Ventura')).toBeVisible();
        await expect(page.getByText('Ada Marlowe')).toBeVisible();
        await page.goto('show/9001/season/1');
        await expect(page.getByText('The story of season 1.')).toBeVisible();
        await page.goto('show/9001/season/1/episode/2');
        await expect(page.getByText('What happens in episode 2 of season 1.')).toBeVisible();
        await expect(page.getByRole('alert')).toHaveCount(0);
        ignoreOfflineErrors(problems);
    });

    test('the home list and its filters work offline once the list was opened', async ({ page, context, problems }) => {
        await prime(page);
        await goOffline(context);
        await page.reload();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();

        await page.getByRole('button', { name: 'Genres', exact: true }).click();
        const popover = page.locator('.filter-popover');
        await popover.getByRole('checkbox', { name: 'Drama' }).click();
        await popover.getByRole('button', { name: 'Apply' }).click();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toHaveCount(0);
        await expect(page.getByRole('link', { name: /The Lighthouse Keepers/ })).toBeVisible();
        ignoreOfflineErrors(problems);
    });

    test('settings are kept on the device and take effect offline', async ({ page, context, problems }) => {
        await prime(page);
        await goOffline(context);

        await page.getByRole('button', { name: 'Open Settings' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('switch', { name: /Home filters/ }).click();
        await dialog.getByRole('switch', { name: /Trailers & videos/ }).click();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Genres', exact: true })).toHaveCount(0);
        expect(await page.evaluate(() => [localStorage.getItem('isHomeFiltersEnabled'), localStorage.getItem('isYoutubeEnabled')])).toEqual(['0', '1']);

        // Still there after a reload with no connection
        await page.reload();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Genres', exact: true })).toHaveCount(0);
        await page.getByRole('button', { name: 'Open Settings' }).click();
        await expect(page.getByRole('dialog').getByRole('switch', { name: /Trailers & videos/ })).toBeChecked();
        ignoreOfflineErrors(problems);
    });

    test('a key cannot be checked offline: the form says so and saves nothing', async ({ page, context, problems }) => {
        await prime(page);
        await goOffline(context);
        // The key check goes to TMDB itself; the tests' stand-in refuses everything outside the site, so make it fail like a lost connection
        await context.route('https://api.themoviedb.org/**', (route) => route.abort('internetdisconnected'));

        await page.getByRole('button', { name: 'Open Settings' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByPlaceholder('Paste your TMDB API key').fill('00000000000000000000000000000000');
        await dialog.getByRole('button', { name: 'Submit' }).click();
        await expect(dialog.getByText('Could not reach TMDB. Check your connection and try again.')).toBeVisible();
        expect(await page.evaluate(() => localStorage.getItem('tmdbApiKey'))).toBeNull();
        ignoreOfflineErrors(problems);
        problems.splice(0, problems.length, ...problems.filter((problem) => !problem.startsWith('blocked request: https://api.themoviedb.org')));
    });

    test('a language that was never used still opens offline: its words are in the saved app', async ({ page, context, problems }) => {
        await prime(page);
        await goOffline(context);

        await page.getByTestId('language-button').click();
        await page.getByRole('menuitemradio', { name: 'Français' }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
        await expect(page.getByRole('heading', { level: 1, name: /Séries TV/ })).toBeVisible();
        await expect(page.getByText("Couldn't load that language")).toHaveCount(0);
        // The choice is saved with the other settings
        expect(await page.evaluate(() => localStorage.getItem('language'))).toBe('fr');
        ignoreOfflineErrors(problems);
    });

    test('the demo\'s example watchlist and its calendar open offline, because they were fetched ahead', async ({ page, context, problems }) => {
        await context.route('**/demo-data/watchlist.json', (route) => route.fulfill({ json: { shows: [{ id: 9001, name: 'The Lighthouse Keepers' }, { id: 9002, name: 'Moonlit Bakery' }] } }));
        const warmed = page.waitForResponse(/demo-data\/tv\/9002\.json/, { timeout: 15_000 });
        await prime(page);
        await warmed; // the home page never opens these shows: the head start did
        await page.waitForTimeout(500); // the worker keeps the answer as it passes

        await goOffline(context);
        await page.goto('calendar');
        await expect(page.getByRole('region', { name: 'Example watchlist' }).getByRole('listitem')).toHaveCount(2);
        await expect(page.getByRole('region', { name: /Sunday, December 20/ }).getByRole('link')).toContainText('The Lighthouse Keepers');
        await expect(page.getByRole('alert')).toHaveCount(0);
        ignoreOfflineErrors(problems);
    });

    test('a search that was never made says you are offline, and the terms page opens (it is part of the saved app)', async ({ page, context, problems }) => {
        await prime(page);
        await goOffline(context);

        await page.goto('search?q=bakery');
        await expect(page.getByRole('alert').getByRole('heading', { name: OFFLINE_TITLE })).toBeVisible();
        await expect(page.getByText("That one isn't in the demo")).toHaveCount(0);

        // Offline, goto can settle while the search page is still on screen (the address never changes), and the search page's two headings are level 1 as well (#159):
        // so look for the terms page's own heading by name, and ask again if the navigation did not land
        await expect(async () => {
            await page.goto('tos');
            await expect(page.getByRole('heading', { level: 1, name: 'Terms of Service/Data Usage' })).toBeVisible({ timeout: 4000 });
        }).toPass({ timeout: 20_000 });
        await expect(page.getByRole('alert')).toHaveCount(0);
        ignoreOfflineErrors(problems);
    });

    test('a search that could not be made does not claim there are no results (#137)', async ({ page, context, problems }) => {
        await prime(page);
        await goOffline(context);

        await page.goto('search?q=bakery');
        await expect(page.getByRole('heading', { level: 1, name: /Couldn't search for/ })).toBeVisible();
        await expect(page.getByText('No Search Results')).toHaveCount(0);
        ignoreOfflineErrors(problems);
    });

    test('a page of the home list that was never saved says so inside the list, and loads by itself when the connection is back (#136)', async ({ page, context, problems }) => {
        // The snapshot has a second page of Trending (the list asks for it as soon as the first is short), which was never opened
        await context.route('**/demo-data/meta.json', (route) => route.fulfill({ json: { version: 1, generatedAt: '2026-12-01T12:00:00.000Z', showCount: 3, popularPages: 2, trendingPages: 2 } }));
        await prime(page);
        const comeBack = await goOffline(context);
        await page.reload();

        const notice = page.getByTestId('load-failed');
        await expect(notice.getByRole('heading', { name: OFFLINE_TITLE })).toBeVisible();
        await expect(notice).toContainText("This list hasn't been saved on this device yet");
        // The shows that did load are still there, and no retry button is offered without a connection
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(notice.getByRole('button')).toHaveCount(0);
        await expectNoViolations(page);

        await comeBack();
        await expect(page.getByTestId('load-failed')).toHaveCount(0);
        ignoreOfflineErrors(problems);
    });

    test('trailers say they need a connection, and cannot be played, while offline (#138)', async ({ page, context, problems }) => {
        await page.addInitScript(() => localStorage.setItem('isYoutubeEnabled', '1'));
        await prime(page);
        await page.goto('show/9001/season/1');
        const play = page.getByRole('button', { name: /Play.*Official Trailer/ });
        await expect(play).toBeEnabled();
        await expect(page.getByText('Trailers need a connection.')).toHaveCount(0);

        const comeBack = await goOffline(context);
        await expect(page.getByText('Trailers need a connection.')).toBeVisible();
        await expect(play).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Open Official Trailer in a larger view' })).toBeDisabled();

        await comeBack();
        await expect(page.getByText('Trailers need a connection.')).toHaveCount(0);
        await expect(play).toBeEnabled();
        ignoreOfflineErrors(problems);
    });
});
