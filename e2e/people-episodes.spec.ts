import { expect, test } from './support/test';

// The episode count under a person is information, not a link: it must not use the accent colour that links wear
test('the episode count under a cast member reads as plain text, like the role line', async ({ page }) => {
    await page.goto('show/9001');
    const card = page.locator('.PeopleList-createdBy-item', { hasText: 'Cleo Ventura' });
    const episodes = card.locator('.PeopleList-createdBy-episodes');
    await expect(episodes).toHaveText(/7/);

    const style = (selector: string) => card.locator(selector).evaluate((element) => {
        const computed = getComputedStyle(element);
        return { color: computed.color, fontWeight: computed.fontWeight, letterSpacing: computed.letterSpacing };
    });
    const count = await style('.PeopleList-createdBy-episodes');
    const role = await style('.PeopleList-createdBy-detail');
    const accent = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--yatw-accent-light)';
        document.body.appendChild(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    });

    expect(count.color).not.toBe(accent);
    expect(count.color).toBe(role.color);
    expect(count.fontWeight).toBe('400');
    expect(count.letterSpacing).toBe('normal');
});
