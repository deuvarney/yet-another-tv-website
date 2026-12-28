import { expect, test } from './support/test';

test.describe('browsing the demo', () => {
    test('the home page lists the snapshot and says it is a demo', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByText("You're browsing a saved snapshot of TMDB from December 2026")).toBeVisible();
        await expect(page.getByRole('link', { name: /The Lighthouse Keepers/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /Silent Harbor/ })).toBeVisible();
        await expect(page.getByText("That's the end of the demo list")).toBeVisible();
    });

    test('the end-of-list notice is drawn above the backdrop pictures, not under them', async ({ page }) => {
        await page.goto('./');
        const notice = page.locator('.demo-end');
        await notice.scrollIntoViewIfNeeded();
        await expect(notice).toBeVisible();
        // Nothing else paints over its middle (the backdrop mosaic used to, which made it look see-through)
        await expect.poll(() => notice.evaluate((element) => {
            const box = element.getBoundingClientRect();
            const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return !!top && element.contains(top);
        })).toBe(true);
    });

    // Issue #26: getPopularShows used to check whether *Trending* was loading. At the end of the demo list the next Trending
    // page is requested and never answered, so Trending stayed "loading" and the click on Popular was ignored.
    test('Popular opens after the end of Trending was reached', async ({ page }) => {
        await page.goto('./');
        await expect(page.getByText("That's the end of the demo list")).toBeVisible();
        await page.getByRole('button', { name: 'Popular' }).click();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await page.getByRole('button', { name: 'Trending' }).click();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
    });

    test('a show leads to its seasons, a season to its episodes', async ({ page }) => {
        await page.goto('./');
        await page.getByRole('link', { name: /The Lighthouse Keepers/ }).click();
        await expect(page).toHaveURL(/\/show\/9001$/);
        await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible();
        await expect(page.getByText('Two sisters inherit a lighthouse')).toBeVisible();
        await expect(page.getByText('Next episode: In 5 days')).toBeVisible();
        await expect(page.getByText('Cleo Ventura')).toBeVisible();

        // On a phone the season list is a menu that opens from a "Seasons" button; on a wide screen it is a sidebar
        const onPhone = test.info().project.name === 'mobile';
        if (onPhone) { await page.getByRole('button', { name: 'Seasons' }).click(); }
        await page.getByRole(onPhone ? 'menuitem' : 'link', { name: /Season 1/ }).click();
        await expect(page).toHaveURL(/\/show\/9001\/season\/1$/);
        await expect(page.getByText('About this season')).toBeVisible();
        await expect(page.getByText('The story of season 1.')).toBeVisible();

        await page.getByRole('link', { name: /S1E2/ }).first().click();
        await expect(page).toHaveURL(/\/show\/9001\/season\/1\/episode\/2$/);
        await expect(page.getByText('What happens in episode 2 of season 1.')).toBeVisible();
        await expect(page.getByText('The Visitor')).toBeVisible();
    });

    test('an episode that has not aired shows when it will', async ({ page }) => {
        await page.goto('show/9001/season/2');
        await expect(page.getByText('3 episodes · 2 aired')).toBeVisible();
        await expect(page.getByText('Airs Dec 20').first()).toBeVisible();
    });

    test('the finished show says so and has no countdown', async ({ page }) => {
        await page.goto('show/9002');
        await expect(page.getByRole('heading', { name: 'Moonlit Bakery' })).toBeVisible();
        await expect(page.getByText('Ended').first()).toBeVisible();
        await expect(page.getByText(/Next episode/)).toHaveCount(0);
    });

    test('a show that is not in the snapshot gets an honest message and a way back', async ({ page }) => {
        await page.goto('show/12345');
        await expect(page.getByText("That one isn't in the demo")).toBeVisible();
        await page.getByRole('link', { name: 'Back to the demo' }).click();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
    });
});

test.describe('deep links on GitHub Pages', () => {
    // The server answers unknown addresses with 404.html (status 404), exactly like GitHub Pages; 404.html sends the visitor
    // to the app, which then shows the page they asked for
    test('a season address typed straight into the browser opens that season', async ({ page }) => {
        const response = await page.goto('show/9001/season/2');
        expect(response?.status(), 'the server answers with 404.html, like GitHub Pages').toBe(404);
        await expect(page).toHaveURL(/\/yet-another-tv-website\/show\/9001\/season\/2$/);
        await expect(page.getByText('3 episodes · 2 aired')).toBeVisible();
    });

    test('an episode address keeps its place too', async ({ page }) => {
        await page.goto('show/9001/season/1/episode/3');
        await expect(page).toHaveURL(/\/show\/9001\/season\/1\/episode\/3$/);
        await expect(page.getByText('What happens in episode 3 of season 1.')).toBeVisible();
    });
});
