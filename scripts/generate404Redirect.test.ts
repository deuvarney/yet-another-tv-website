import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { postBuildSteps } from './generate404Redirect';

const INDEX = `<script>
  if (window.location.pathname.replace(/\\/+$/, '') === '{{BasePathPlaceHolder}}' ||
    window.location.pathname === '{{BasePathPlaceHolder}}/') {}
</script>`;

let dist: string;
beforeEach(() => {
    dist = fs.mkdtempSync(path.join(os.tmpdir(), 'yatw-dist-'));
    fs.writeFileSync(path.join(dist, 'index.html'), INDEX);
    vi.spyOn(console, 'log').mockImplementation(() => { /* quiet */ });
});
afterEach(() => { fs.rmSync(dist, { recursive: true, force: true }); });

const read = (file: string) => fs.readFileSync(path.join(dist, file), 'utf-8');

describe('postBuildSteps (deep links on GitHub Pages)', () => {
    it('makes a 404 page that remembers the address and sends visitors to the app root', () => {
        postBuildSteps({ VITE_WEB_BASEPATH: '/yet-another-tv-website' }, dist);
        const page = read('404.html');
        expect(page).toContain("sessionStorage.setItem('redirect', window.location.pathname + window.location.search + window.location.hash)");
        expect(page).toContain("window.location.href = '/yet-another-tv-website/';");
    });
    it('teaches index.html which address is the home page', () => {
        postBuildSteps({ VITE_WEB_BASEPATH: '/yet-another-tv-website' }, dist);
        const html = read('index.html');
        expect(html).not.toContain('{{BasePathPlaceHolder}}');
        expect(html).toContain("=== '/yet-another-tv-website'");
        expect(html).toContain("=== '/yet-another-tv-website/'");
    });
    it('treats "/repo/" like "/repo" (otherwise the home page is never recognised and the redirect goes to "//")', () => {
        postBuildSteps({ VITE_WEB_BASEPATH: '/repo/' }, dist);
        expect(read('404.html')).toContain("window.location.href = '/repo/';");
        expect(read('index.html')).toContain("=== '/repo'");
    });
    it('works at the root of a domain', () => {
        postBuildSteps({}, dist);
        expect(read('404.html')).toContain("window.location.href = '/';");
        expect(read('index.html')).not.toContain('{{BasePathPlaceHolder}}');
    });
});
