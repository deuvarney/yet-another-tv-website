import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { writeSitemap } from './seoFiles';

let dist: string;
beforeEach(() => { dist = fs.mkdtempSync(path.join(os.tmpdir(), 'yatw-seo-')); vi.spyOn(console, 'log').mockImplementation(() => { /* quiet */ }); });
afterEach(() => { fs.rmSync(dist, { recursive: true, force: true }); });
const sitemap = () => fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf-8');

describe('sitemap', () => {
    it('lists absolute addresses under the base path', () => {
        writeSitemap('https://example.github.io', '/yet-another-tv-website', dist);
        expect(sitemap()).toContain('<loc>https://example.github.io/yet-another-tv-website/</loc>');
        expect(sitemap()).toContain('<loc>https://example.github.io/yet-another-tv-website/tos</loc>');
    });
    it('does not care about stray slashes', () => {
        writeSitemap('https://example.github.io/', 'yet-another-tv-website/', dist);
        expect(sitemap()).toContain('<loc>https://example.github.io/yet-another-tv-website/</loc>');
        expect(sitemap()).not.toContain('//yet-another');
    });
    it('works at the root of a domain', () => {
        writeSitemap('https://example.com', '/', dist);
        expect(sitemap()).toContain('<loc>https://example.com/</loc>');
        expect(sitemap()).toContain('<loc>https://example.com/tos</loc>');
    });
});
