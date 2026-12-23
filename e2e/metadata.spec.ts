import { expect, test } from './support/test';

const SITE = 'https://deuvarney.github.io/yet-another-tv-website/';

/** PNG width and height from the file header */
const pngSize = (bytes: Buffer) => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) });

test.describe('icons', () => {
    test('every icon the page declares loads, is an image, and is the size it says', async ({ page }) => {
        await page.goto('./');
        const icons = await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((links) =>
            links.map((link) => ({ rel: link.getAttribute('rel'), href: (link as HTMLLinkElement).href, sizes: link.getAttribute('sizes') })));
        expect(icons.map((icon) => icon.rel)).toEqual(expect.arrayContaining(['icon', 'apple-touch-icon']));
        expect(icons.length).toBeGreaterThanOrEqual(3);

        for (const icon of icons) {
            const response = await page.request.get(icon.href);
            expect(response.status(), icon.href).toBe(200);
            expect(response.headers()['content-type'], icon.href).toMatch(/^image\//);
            // Under the GitHub Pages sub-path: not the browser's default /favicon.ico at the domain root
            expect(new URL(icon.href).pathname, icon.href).toMatch(/^\/yet-another-tv-website\//);
        }
        const apple = icons.find((icon) => icon.rel === 'apple-touch-icon');
        expect(pngSize(await (await page.request.get(apple!.href)).body())).toEqual({ width: 180, height: 180 });
    });

    test('a page opened by its own address (through 404.html) has the same icons', async ({ page }) => {
        await page.goto('show/9001/season/2');
        await expect(page).toHaveURL(/\/show\/9001\/season\/2$/);
        const hrefs = await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((links) => links.map((link) => new URL((link as HTMLLinkElement).href).pathname));
        expect(hrefs.sort()).toEqual(['/yet-another-tv-website/apple-touch-icon.png', '/yet-another-tv-website/favicon.ico', '/yet-another-tv-website/icon.svg']);
    });

    test('the other app icons exist at the sizes installable apps need', async ({ page }) => {
        for (const [file, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['icon-maskable-512.png', 512]] as const) {
            const response = await page.request.get(`${file}`);
            expect(response.status(), file).toBe(200);
            expect(pngSize(await response.body()), file).toEqual({ width: size, height: size });
        }
    });
});

test.describe('finding and sharing', () => {
    test('the page declares what link previews need, with absolute addresses', async ({ page }) => {
        await page.goto('./');
        const meta = async (selector: string) => page.locator(selector).first().getAttribute('content');
        expect(await meta('meta[property="og:title"]')).toBe('Yet Another TV Website');
        expect(await meta('meta[property="og:description"]')).toBeTruthy();
        expect(await meta('meta[property="og:type"]')).toBe('website');
        expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image');
        for (const selector of ['meta[property="og:url"]', 'meta[property="og:image"]', 'meta[name="twitter:image"]']) {
            expect(await meta(selector), selector).toMatch(new RegExp(`^${SITE}`));
        }
        expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(SITE);
        expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBeTruthy();
    });

    test('the preview image exists and has the size the page promises (1200x630)', async ({ page }) => {
        await page.goto('./');
        const image = await page.locator('meta[property="og:image"]').getAttribute('content');
        // The address is the production one: ask this server for the same path
        const response = await page.request.get(new URL(image!).pathname.replace('/yet-another-tv-website/', ''));
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toBe('image/png');
        expect(pngSize(await response.body())).toEqual({ width: 1200, height: 630 });
    });

    test('there is always exactly one description, and it follows the page', async ({ page }) => {
        const description = page.locator('meta[name="description"]');
        await page.goto('./');
        await expect(description).toHaveCount(1);
        const defaultText = await description.getAttribute('content');
        expect(defaultText).toContain('Browse trending and popular TV shows');

        await page.goto('show/9001');
        await expect(page.getByRole('heading', { name: 'The Lighthouse Keepers' })).toBeVisible();
        await expect(description).toHaveCount(1);
        await expect(description).toHaveAttribute('content', 'Two sisters inherit a lighthouse and the secrets in its cellar.');

        // Back to the home page by clicking, without reloading: the default comes back
        await page.getByRole('link', { name: 'Home' }).click();
        await expect(page.getByRole('link', { name: /Moonlit Bakery/ })).toBeVisible();
        await expect(description).toHaveCount(1);
        await expect(description).toHaveAttribute('content', defaultText!);
    });

    test('the sitemap is served and lists the home page', async ({ page }) => {
        const response = await page.request.get('sitemap.xml');
        expect(response.status()).toBe(200);
        expect(await response.text()).toContain(`<loc>${SITE}</loc>`);
    });
});
