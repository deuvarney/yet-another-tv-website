import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect } from './test';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Entrance animations make colours and positions unreliable: wait until the finite ones have ended (shimmers loop forever; a scroll-driven one, like the backdrop mosaic's drift, never ends: it follows the scroll position) */
export async function settled(page: Page) {
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity).length)).toBe(0);
}

export async function expectNoViolations(page: Page, disabledRules: string[] = []) {
    await settled(page);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).disableRules(disabledRules).analyze();
    const report = violations.map((v) => `${v.impact} ${v.id}: ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n    ')}`);
    expect(report, 'accessibility violations (axe, WCAG 2.2 AA + best practice)').toEqual([]);
}
