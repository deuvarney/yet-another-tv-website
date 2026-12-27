import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain .mjs script, run by the weekly workflow
import { decideRefresh, liveMetaUrl, parseMaxAgeDays } from './demoRefresh.mjs';
// @ts-expect-error a plain .mjs script, shared by deploy.yml and the weekly workflow
import { demoCacheKey, hashOneFile, isoWeek } from './demoCacheKey.mjs';

const now = new Date('2026-12-27T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

describe('decideRefresh', () => {
    it('leaves a fresh snapshot with its cache entry alone, and says so', () => {
        const decision = decideRefresh({ cachePresent: true, generatedAt: daysAgo(2), now, maxAgeDays: 8 });
        expect(decision.refresh).toBe(false);
        expect(decision.reasons).toEqual([]);
        expect(decision.summary).toMatch(/Nothing to do/);
        expect(decision.summary).toMatch(/2\.0 days old/);
    });

    it('refreshes when the cache entry is gone, even if the live snapshot is fresh', () => {
        const decision = decideRefresh({ cachePresent: false, generatedAt: daysAgo(1), now });
        expect(decision.refresh).toBe(true);
        expect(decision.reasons).toHaveLength(1);
        expect(decision.summary).toMatch(/no Actions cache entry/);
    });

    it('refreshes when the live snapshot is older than the limit, even with a cache entry', () => {
        const decision = decideRefresh({ cachePresent: true, generatedAt: daysAgo(9), now, maxAgeDays: 8 });
        expect(decision.refresh).toBe(true);
        expect(decision.summary).toMatch(/9\.0 days old \(more than 8\)/);
    });

    it('treats exactly the limit as still fresh', () => {
        expect(decideRefresh({ cachePresent: true, generatedAt: daysAgo(8), now, maxAgeDays: 8 }).refresh).toBe(false);
    });

    it('refreshes when the site has no snapshot at all', () => {
        expect(decideRefresh({ cachePresent: true, generatedAt: null, now }).summary).toMatch(/no demo snapshot/);
        expect(decideRefresh({ cachePresent: true, generatedAt: undefined, now }).refresh).toBe(true);
    });

    it('refreshes when generatedAt cannot be read, rather than trusting it', () => {
        expect(decideRefresh({ cachePresent: true, generatedAt: '', now }).refresh).toBe(true);
        expect(decideRefresh({ cachePresent: true, generatedAt: 'last tuesday', now }).summary).toMatch(/not a date/);
    });

    it('lists every reason when several apply', () => {
        const decision = decideRefresh({ cachePresent: false, generatedAt: daysAgo(30), now, maxAgeDays: 8 });
        expect(decision.reasons).toHaveLength(2);
    });

    it('does not mind a generatedAt a little in the future (clock differences)', () => {
        expect(decideRefresh({ cachePresent: true, generatedAt: daysAgo(-0.01), now }).refresh).toBe(false);
    });

    it('uses a default limit of 8 days', () => {
        expect(decideRefresh({ cachePresent: true, generatedAt: daysAgo(7.9), now }).refresh).toBe(false);
        expect(decideRefresh({ cachePresent: true, generatedAt: daysAgo(8.1), now }).refresh).toBe(true);
    });
});

describe('parseMaxAgeDays', () => {
    it('defaults, accepts a positive number and refuses anything else', () => {
        expect(parseMaxAgeDays(undefined)).toBe(8);
        expect(parseMaxAgeDays('')).toBe(8);
        expect(parseMaxAgeDays('10')).toBe(10);
        expect(() => parseMaxAgeDays('abc')).toThrow();
        expect(() => parseMaxAgeDays('0')).toThrow();
        expect(() => parseMaxAgeDays('-3')).toThrow();
    });
});

describe('liveMetaUrl', () => {
    it('is built from the site address and the base path', () => {
        expect(liveMetaUrl('VITE_WEB_BASEPATH=/some-repo\nVITE_SITE_URL=https://example.github.io\n')).toBe('https://example.github.io/some-repo/demo-data/meta.json');
        expect(liveMetaUrl('VITE_SITE_URL=https://example.github.io/\nVITE_WEB_BASEPATH=/some-repo/\n')).toBe('https://example.github.io/some-repo/demo-data/meta.json');
    });

    it('handles a site served from the root', () => {
        expect(liveMetaUrl('VITE_SITE_URL=https://example.org\nVITE_WEB_BASEPATH=/\n')).toBe('https://example.org/demo-data/meta.json');
    });

    it('fails loudly when a setting is missing', () => {
        expect(() => liveMetaUrl('VITE_SITE_URL=https://example.org\n')).toThrow();
    });
});

describe('isoWeek', () => {
    it('matches `date -u +%G-W%V` around the year boundaries', () => {
        expect(isoWeek(new Date('2026-12-27T23:59:59Z'))).toBe('2026-W52'); // a Sunday
        expect(isoWeek(new Date('2026-12-28T00:00:00Z'))).toBe('2026-W53'); // the Monday after: 2026 has 53 weeks
        expect(isoWeek(new Date('2027-01-03T12:00:00Z'))).toBe('2026-W53');
        expect(isoWeek(new Date('2027-01-04T00:00:00Z'))).toBe('2027-W01');
        expect(isoWeek(new Date('2024-12-30T00:00:00Z'))).toBe('2025-W01'); // belongs to the next year
        expect(isoWeek(new Date('2021-01-03T00:00:00Z'))).toBe('2020-W53');
        expect(isoWeek(new Date('2026-01-01T00:00:00Z'))).toBe('2026-W01');
    });
});

describe('demoCacheKey', () => {
    it('is the same format the deploy used with hashFiles(), so the existing cache entries keep matching', () => {
        // sha256(sha256(bytes)) is what hashFiles() of a single file computes (the script's own key was checked once against a real cache entry of the repository)
        expect(hashOneFile(Buffer.from('abc'))).toBe('4f8b42c22dd3729b519ba6f68d2da7cc5b2d606d05daed5ad5128cc03e6c6358');
        expect(demoCacheKey(Buffer.from('abc'), new Date('2026-12-27T00:00:00Z'))).toBe('demo-data-4f8b42c22dd3729b519ba6f68d2da7cc5b2d606d05daed5ad5128cc03e6c6358-2026-W52');
    });

    it('changes with the script and with the week', () => {
        const date = new Date('2026-12-27T00:00:00Z');
        expect(demoCacheKey(Buffer.from('a'), date)).not.toBe(demoCacheKey(Buffer.from('b'), date));
        expect(demoCacheKey(Buffer.from('a'), date)).not.toBe(demoCacheKey(Buffer.from('a'), new Date('2027-01-05T00:00:00Z')));
    });
});
