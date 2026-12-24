import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './support/test';

// The global `button` style in src/index.css (grey background, blue hover border) is what a bare <button> gets. The shadcn Button
// variants must not inherit it unless they mean to: a transparent variant that renders grey (issue #66) also fails contrast.
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

test.describe('button variants', () => {
    test('the ghost variant is transparent until hovered, and has no hover border', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('isHomeFiltersEnabled', '1'));
        await page.goto('./');
        await page.getByRole('button', { name: 'Country', exact: true }).click();
        const clear = page.getByRole('button', { name: 'Clear' });
        await expect(clear).toBeVisible();
        await expect(clear).toHaveCSS('background-color', TRANSPARENT);

        // "Clear" is disabled (it takes no hover) until something is picked
        await page.getByRole('checkbox').first().click();
        await clear.hover();
        await expect(clear).toHaveCSS('border-top-color', TRANSPARENT);
        // The tint is only for devices that can hover (Tailwind's hover: variants), so not on the phone profile
        if (test.info().project.name === 'desktop') { await expect(clear).not.toHaveCSS('background-color', TRANSPARENT); }
    });

    test('the link variant is a transparent blue link that passes contrast', async ({ page }) => {
        await page.goto('./');
        // A button wearing exactly the classes the variant gives, placed on the page background
        // (read from the source: importing the component would pull React and the path aliases into the e2e type check)
        const source = fs.readFileSync(path.resolve(import.meta.dirname, '../src/components/ui/button.tsx'), 'utf8');
        const classes = source.match(/^\s*link:\s*"([^"]+)"/m)![1];
        const result = await page.evaluate((className) => {
            const button = document.createElement('button');
            button.className = className;
            button.textContent = 'A link-style button';
            document.body.append(button);
            const style = getComputedStyle(button);
            const page = getComputedStyle(document.body).backgroundColor;
            const out = { background: style.backgroundColor, color: style.color, page };
            button.remove();
            return out;
        }, classes);
        expect(result.background).toBe(TRANSPARENT);
        expect(contrast(result.color, result.page)).toBeGreaterThanOrEqual(4.5);
    });
});

function channels(color: string): number[] {
    const values = color.match(/[\d.]+/g)!.map(Number);
    return values.slice(0, 3);
}

function luminance(color: string) {
    const [r, g, b] = channels(color).map((value) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string) {
    const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
}
