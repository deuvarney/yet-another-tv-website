import fs from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { snapshot } from './support/snapshot';
import { expect, test } from './support/test';

// The Previous / Next links under the episode hero (src/uiComponents/EpisodePager): side by side on a phone too, half the width each,
// still two columns when one neighbour is missing, big enough to hit, and in the site's language.
// In the invented snapshot The Lighthouse Keepers' first season has 4 episodes, and Moonlit Bakery's second episode is called "Episode 2".

const messages = (code: string): Record<string, string> => JSON.parse(fs.readFileSync(new URL(`../src/i18n/messages/${code}.json`, import.meta.url), 'utf8'));

const SEASON = 'show/9001/season/1';
const pager = (page: Page) => page.locator('nav.episode-pager');
const previousLink = (page: Page) => pager(page).locator('.episode-pager-prev');
const nextLink = (page: Page) => pager(page).locator('.episode-pager-next');

type Box = { x: number; y: number; width: number; height: number };
const box = async (locator: Locator): Promise<Box> => (await locator.boundingBox())!;
async function open(page: Page, path: string) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(pager(page)).toBeVisible();
    // The page fades in: measure once it has stopped moving
    await page.waitForTimeout(700);
}

/** The episode page with the third episode's title made very long (and the first one's too), so the two-line cut-off shows */
async function useLongTitles(page: Page) {
    const season = JSON.parse(JSON.stringify(snapshot()['tv/9001/season/1.json'])) as { episodes: Array<{ name: string }> };
    season.episodes[0].name = 'In Which a Very Long Episode Title Is Cut Short With an Ellipsis After Two Lines';
    season.episodes[2].name = 'Another Extremely Long Episode Name That Keeps Going and Going Without Any Break At All';
    await page.context().route('**/demo-data/tv/9001/season/1.json', (route) => route.fulfill({ json: season }));
}

// 360 and 390 are the common phone widths; the Pixel 7 project (412) is covered by the test after the loop
for (const width of [360, 390]) {
    test.describe(`on a ${width}px phone`, () => {
        test.beforeEach(async ({ page }) => { await page.setViewportSize({ width, height: 800 }); });

        test('a middle episode: Previous and Next sit side by side, equally tall, at least 48px high, and link to the neighbours', async ({ page }) => {
            await open(page, `${SEASON}/episode/2`);
            const [previous, next] = [await box(previousLink(page)), await box(nextLink(page))];
            expect(Math.abs(previous.y - next.y), 'on one row').toBeLessThanOrEqual(1);
            expect(Math.abs(previous.height - next.height), 'equally tall').toBeLessThanOrEqual(1);
            expect(previous.height).toBeGreaterThanOrEqual(48);
            expect(Math.abs(previous.width - next.width), 'half the width each').toBeLessThanOrEqual(1);
            expect(previous.x, 'Previous on the start side').toBeLessThan(next.x);
            expect(next.x + next.width).toBeLessThanOrEqual(width);
            await expect(previousLink(page)).toHaveAttribute('href', /\/show\/9001\/season\/1\/episode\/1$/);
            await expect(nextLink(page)).toHaveAttribute('href', /\/show\/9001\/season\/1\/episode\/3$/);
            // It is the Previous / Next pair that is a row, not a column of two bars
            expect(next.y + next.height, 'no stacked second row of links').toBeLessThan(previous.y + previous.height + 1);
        });

        test('the first and the last episode keep both columns, so the other link does not move', async ({ page }) => {
            await open(page, `${SEASON}/episode/2`);
            const [middlePrevious, middleNext] = [await box(previousLink(page)), await box(nextLink(page))];

            await open(page, `${SEASON}/episode/1`);
            await expect(previousLink(page)).toHaveCount(0);
            const first = await box(nextLink(page));
            expect(first.x).toBeCloseTo(middleNext.x, 0);
            expect(first.width).toBeCloseTo(middleNext.width, 0);
            expect(first.height).toBeCloseTo(middleNext.height, 0);
            expect(first.x, 'Next stays on the end side').toBeGreaterThan(width / 2);
            await expect(nextLink(page)).toHaveAttribute('href', /episode\/2$/);

            await open(page, `${SEASON}/episode/4`);
            await expect(nextLink(page)).toHaveCount(0);
            const last = await box(previousLink(page));
            expect(last.x).toBeCloseTo(middlePrevious.x, 0);
            expect(last.width).toBeCloseTo(middlePrevious.width, 0);
            expect(last.height).toBeCloseTo(middlePrevious.height, 0);
            expect(last.x, 'Previous stays on the start side').toBeLessThan(width / 2);
            await expect(previousLink(page)).toHaveAttribute('href', /episode\/3$/);
        });

        test('long titles stop after two lines, both links are the same height, and the whole title is in the link\'s name', async ({ page }) => {
            await useLongTitles(page);
            await open(page, `${SEASON}/episode/2`);
            const [previous, next] = [await box(previousLink(page)), await box(nextLink(page))];
            expect(Math.abs(previous.height - next.height)).toBeLessThanOrEqual(1);
            for (const link of [previousLink(page), nextLink(page)]) {
                const title = link.locator('strong');
                const { lines, cut } = await title.evaluate((el) => ({ lines: Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)), cut: el.scrollHeight > el.clientHeight }));
                expect(lines, 'two lines at most').toBe(2);
                expect(cut, 'the rest is cut off on screen').toBe(true);
            }
            await expect(page.getByRole('link', { name: /Next.*Another Extremely Long Episode Name That Keeps Going and Going Without Any Break At All/ })).toBeVisible();
            await expect(page.getByRole('link', { name: /Previous.*In Which a Very Long Episode Title Is Cut Short With an Ellipsis After Two Lines/ })).toBeVisible();
        });
    });
}

test('on the Pixel 7 project\'s own screen the links are one row, equally tall and big enough to tap', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'the phone project only');
    await open(page, `${SEASON}/episode/3`);
    const [previous, next] = [await box(previousLink(page)), await box(nextLink(page))];
    expect(Math.abs(previous.y - next.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(previous.height - next.height)).toBeLessThanOrEqual(1);
    expect(previous.height).toBeGreaterThanOrEqual(48);
    expect(previous.x).toBeLessThan(next.x);
});

test('on a wide screen too, the two links are side by side with Previous first', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, `${SEASON}/episode/2`);
    const [previous, next] = [await box(previousLink(page)), await box(nextLink(page))];
    expect(Math.abs(previous.y - next.y)).toBeLessThanOrEqual(1);
    expect(previous.x).toBeLessThan(next.x);
});

test('says where you are in the season', async ({ page }) => {
    await open(page, `${SEASON}/episode/3`);
    await expect(pager(page).getByText('Episode 3 of 4', { exact: true })).toBeVisible();
});

test('shows the generic names TMDB gives untitled episodes in the visitor\'s language', async ({ page }) => {
    const german = messages('de');
    await page.addInitScript(() => localStorage.setItem('language', 'de'));
    // The first episode's Next link is the second episode, which TMDB calls "Episode 2"
    await open(page, 'show/9002/season/1/episode/1');
    const expected = german['episode.pagerItem'].replace('{number}', '2').replace('{name}', german['episode.number'].replace('{number}', '2'));
    await expect(nextLink(page).locator('strong')).toHaveText(expected);
    await expect(pager(page).getByText('Episode 2')).toHaveCount(0);
    await expect(pager(page).getByText(german['episode.pagerPosition'].replace('{current}', '1').replace('{total}', '2'), { exact: true })).toBeVisible();
});

test('English keeps the generic name as it is', async ({ page }) => {
    await open(page, 'show/9002/season/1/episode/1');
    await expect(nextLink(page).locator('strong')).toHaveText('2. Episode 2');
});

test.describe('in Arabic (right to left)', () => {
    const arabic = messages('ar');
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('language', 'ar'));
        await page.setViewportSize({ width: 390, height: 800 });
    });

    test('Previous is on the right, Next on the left, and the chevrons are mirrored', async ({ page }) => {
        await open(page, `${SEASON}/episode/2`);
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
        const [previous, next] = [await box(previousLink(page)), await box(nextLink(page))];
        expect(Math.abs(previous.y - next.y)).toBeLessThanOrEqual(1);
        expect(previous.x, 'Previous on the right').toBeGreaterThan(next.x);
        await expect(previousLink(page).locator('small')).toHaveText(arabic['episode.pagerPrevious']);
        // The arrow of the pair that is drawn pointing left is flipped, so Previous points right and Next points left
        for (const link of [previousLink(page), nextLink(page)]) {
            expect(await link.locator('svg').evaluate((el) => getComputedStyle(el).scale), 'chevron flipped').toMatch(/^-1/);
        }
    });

    test('the first episode leaves the Previous column (on the right) empty, and Next stays on the left', async ({ page }) => {
        await open(page, `${SEASON}/episode/2`);
        const middleNext = await box(nextLink(page));
        await open(page, `${SEASON}/episode/1`);
        const next = await box(nextLink(page));
        expect(next.x).toBeCloseTo(middleNext.x, 0);
        expect(next.x + next.width, 'Next in the left half').toBeLessThan(390 / 2 + 1);
    });
});

// Issue #129: the snapshot's episodes have no Arabic title (episodes stay English in demo mode, as on TMDB without a translation). A title is
// shaped by its own script (dir="auto"), but its card is laid out in the page's direction: it must sit at the card's start edge, which is
// the right edge in Arabic, on the same side as the label, not drift to the left because the English text is left to right.
test.describe('an English episode title on the Arabic site', () => {
    test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('language', 'ar')); });

    /** The first and third episode get short names, so the titles are one line and clearly shorter than the card */
    async function useShortTitles(page: Page) {
        const season = JSON.parse(JSON.stringify(snapshot()['tv/9001/season/1.json'])) as { episodes: Array<{ name: string }> };
        season.episodes[0].name = 'Pilot';
        season.episodes[2].name = 'Finale';
        await page.context().route('**/demo-data/tv/9001/season/1.json', (route) => route.fulfill({ json: season }));
    }
    /** Right edge of the title's text, and of the box it sits in (`strong`) */
    const titleEdges = (link: Locator) => link.locator('strong').evaluate((strong) => {
        const range = document.createRange();
        range.selectNodeContents(strong);
        return { text: range.getBoundingClientRect().right, box: strong.getBoundingClientRect().right, boxLeft: strong.getBoundingClientRect().left, textLeft: range.getBoundingClientRect().left };
    });
    /** The right edge a title belongs at: on a desktop the label and title share a column beside the chevron (the label ends there); on a phone
     *  the title spans the card under the chevron and the label, so it is the card's content edge */
    const startEdge = (link: Locator, desktop: boolean) => link.evaluate((el, useLabel) => {
        const style = getComputedStyle(el);
        return useLabel ? el.querySelector('small')!.getBoundingClientRect().right : el.getBoundingClientRect().right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth);
    }, desktop);

    for (const { name, size } of [{ name: 'phone', size: { width: 390, height: 800 } }, { name: 'desktop', size: { width: 1280, height: 800 } }]) {
        test(`a short title sits at the right edge of its card, where the label ends (${name})`, async ({ page }) => {
            await page.setViewportSize(size);
            await useShortTitles(page);
            await open(page, `${SEASON}/episode/2`);
            await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
            for (const [link, title] of [[previousLink(page), '1. Pilot'], [nextLink(page), '3. Finale']] as const) {
                await expect(link.locator('strong')).toHaveText(title); // still English: this is what is under test
                const edges = await titleEdges(link);
                const edge = await startEdge(link, name === 'desktop');
                expect(Math.abs(edge - edges.text), `"${title}" ends at the start edge`).toBeLessThanOrEqual(1);
                expect(edges.textLeft - await link.evaluate((el) => el.getBoundingClientRect().left), 'and is not stretched across the card').toBeGreaterThan(20);
            }
        });
    }

    test('a title that wraps fills the width from the start edge', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 800 });
        await open(page, `${SEASON}/episode/2`); // "1. The Lighthouse Keepers: S1E1" takes two lines in a half-width card
        for (const link of [previousLink(page), nextLink(page)]) {
            const edges = await titleEdges(link);
            expect(Math.abs((await startEdge(link, false)) - edges.box), 'its box starts at the right edge').toBeLessThanOrEqual(1);
            expect(await link.locator('strong').evaluate((el) => el.getClientRects().length && el.clientHeight), 'two lines').toBeGreaterThan(30);
        }
    });

    test('a very long title is still cut after two lines, from the same edge, and still shaped by its own script', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 800 });
        await useLongTitles(page);
        await open(page, `${SEASON}/episode/2`);
        const strong = previousLink(page).locator('strong');
        await expect(strong).toHaveAttribute('dir', 'auto'); // so the ellipsis ends the English text
        const { height, scrollHeight, lineHeight } = await strong.evaluate((el) => ({ height: el.clientHeight, scrollHeight: el.scrollHeight, lineHeight: parseFloat(getComputedStyle(el).lineHeight) }));
        expect(height, 'two lines at most').toBeLessThanOrEqual(lineHeight * 2 + 1);
        expect(scrollHeight, 'there is more text than shows').toBeGreaterThan(height + 1);
        expect(Math.abs((await startEdge(previousLink(page), false)) - (await titleEdges(previousLink(page))).box)).toBeLessThanOrEqual(1);
    });
});

test.describe('touch and keyboard feedback', () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 390, height: 800 }); });

    test('pressing a link answers at once (Calm mode stops the animation, so the effect can be measured)', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
        await open(page, `${SEASON}/episode/2`);
        const link = nextLink(page);
        const look = () => link.evaluate((el) => ({ transform: getComputedStyle(el).transform, background: getComputedStyle(el).backgroundColor }));
        const resting = await look();
        const target = await box(link);
        await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
        await page.mouse.down();
        // Calm mode shortens the transition to a hundredth of a millisecond: it ends within a frame
        await expect.poll(async () => (await look()).transform).toMatch(/^matrix\(0\.9/);
        // The colour is its own transition: wait for it too, instead of reading it in the same instant the transform is seen
        await expect.poll(async () => (await look()).background).not.toBe(resting.background);
        // Let go away from the link, so the press is not a click
        await page.mouse.move(2, 2);
        await page.mouse.up();
        await expect(page).toHaveURL(/episode\/2$/);
    });

    test('keyboard focus draws a ring', async ({ page }) => {
        await open(page, `${SEASON}/episode/2`);
        await page.keyboard.press('Tab');
        await nextLink(page).focus();
        const ring = await nextLink(page).evaluate((el) => { const style = getComputedStyle(el); return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) }; });
        expect(ring.style).toBe('solid');
        expect(ring.width).toBeGreaterThanOrEqual(2);
    });

    test('a link that is tabbed to scrolls to below the sticky header, not under it', async ({ page }) => {
        await open(page, `${SEASON}/episode/2`);
        const header = await box(page.locator('.app-header'));
        const margin = await previousLink(page).evaluate((el) => parseFloat(getComputedStyle(el).scrollMarginTop));
        expect(margin).toBeGreaterThanOrEqual(header.height);
    });

    test('no motion beyond what Calm mode allows', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('calmMode', '1'));
        await open(page, `${SEASON}/episode/2`);
        for (const link of [previousLink(page), nextLink(page)]) {
            expect(await link.evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(0.001);
        }
    });
});

test('the pager is not sticky: only the app header is, so nothing else covers the links as the page scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await open(page, `${SEASON}/episode/2`);
    for (const element of [pager(page), previousLink(page), nextLink(page)]) {
        expect(await element.evaluate((el) => getComputedStyle(el).position)).toBe('static');
    }
});
