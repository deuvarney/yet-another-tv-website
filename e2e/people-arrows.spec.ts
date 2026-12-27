import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

// The carousel arrows must sit at the vertical middle of the photos, not of the whole card (which has the name and role under the photo)
const SIZES = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 820, height: 1180 },
    { name: 'phone', width: 390, height: 844 },
];

/** Vertical centre of each arrow and of the photo, in page pixels */
async function centres(page: Page) {
    const photo = page.locator('.PeopleList-createdBy-item').first().locator('.PeopleList-createdBy-image');
    await expect(photo).toBeVisible();
    // The cards fade up when they appear: measure once they have settled
    await page.waitForTimeout(1200);
    const photoBox = (await photo.boundingBox())!;
    const arrows = [];
    for (const name of ['people-nav-prev', 'people-nav-next']) {
        const arrow = page.locator('.PeopleList-createdBy').first().locator(`.${name}`);
        const box = (await arrow.boundingBox())!;
        arrows.push({ name, offset: box.y + box.height / 2 - (photoBox.y + photoBox.height / 2) });
    }
    return arrows;
}

for (const size of SIZES) {
    test(`the arrows are centred on the photos on a ${size.name}`, async ({ page }) => {
        await page.setViewportSize({ width: size.width, height: size.height });
        await page.goto('show/9001');
        for (const arrow of await centres(page)) {
            expect(Math.abs(arrow.offset), `${arrow.name} is ${arrow.offset}px from the photo's middle`).toBeLessThanOrEqual(2);
        }
    });
}

test.describe('in Arabic (right to left)', () => {
    test.use({ locale: 'ar-SA' });

    test('the arrows are centred on the photos', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto('show/9001');
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
        for (const arrow of await centres(page)) {
            expect(Math.abs(arrow.offset), `${arrow.name} is ${arrow.offset}px from the photo's middle`).toBeLessThanOrEqual(2);
        }
    });
});

test('an arrow that can be used sits at the same height as one that is hidden', async ({ page }) => {
    // Narrow enough that the cast cannot all fit, so "next" is enabled while "previous" is still hidden
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('show/9001');
    const section = page.locator('.PeopleList-createdBy').first();
    const next = section.locator('.people-nav-next');
    const prev = section.locator('.people-nav-prev');
    await expect(section.locator('.PeopleList-createdBy-image').first()).toBeVisible();
    await page.waitForTimeout(1200);
    test.skip(await next.isDisabled(), 'the cast fits at this width, so there is nothing to compare');
    const centre = async (locator: typeof next) => { const box = (await locator.boundingBox())!; return box.y + box.height / 2; };
    expect(await prev.isDisabled()).toBe(true);
    expect(Math.abs((await centre(next)) - (await centre(prev)))).toBeLessThanOrEqual(1);
});
