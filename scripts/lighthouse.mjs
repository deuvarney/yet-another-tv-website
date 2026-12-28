/**
 * Runs Lighthouse against the built site (yarn build first) and fails when accessibility, best practices, SEO or layout
 * shift fall below the limits below. Performance is reported and only warns, because it depends on the machine.
 *
 *   yarn lighthouse                 all pages, mobile settings (what Google measures)
 *   LH_DESKTOP=1 yarn lighthouse    desktop settings
 *   LH_DIST=/path/to/dist yarn lighthouse    measure another build (to compare before and after)
 *
 * Like the browser tests it runs in demo mode on the made-up snapshot, so it needs no key and no network:
 *  - ./dist is served under the real sub-path, with unknown addresses answered by index.html (Lighthouse refuses a
 *    page whose status is 404, which is what GitHub Pages sends before 404.html redirects),
 *  - /demo-data/ comes from e2e/support/snapshot.ts,
 *  - the image CDN and YouTube thumbnails are pointed at a local HTTPS server that answers with a plain grey picture.
 * Reports (HTML + JSON) are written to ./lighthouse-report.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from '@playwright/test';
import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { snapshot } from '../e2e/support/snapshot.ts';

const BASE = '/yet-another-tv-website';
const DIST = path.resolve(process.env.LH_DIST || path.join(import.meta.dirname, '../dist')); // LH_DIST: measure another build, to compare
const REPORTS = path.resolve(import.meta.dirname, '../lighthouse-report');
const DESKTOP = process.env.LH_DESKTOP === '1';

/** Lowest score (0-1) that is allowed. Performance has none: it is shown, never failed on. */
const MINIMUM = { accessibility: 1, 'best-practices': 1, seo: 1 };
/** Largest allowed cumulative layout shift (Google's "good" is 0.1) */
const MAX_LAYOUT_SHIFT = 0.1;
/** Below this, performance gets a warning in the output */
const PERFORMANCE_WARNING = 0.9;

/** Audits about the pictures themselves. The stand-in picture is one grey rectangle for every slot, so these would only judge it. */
const SKIPPED_AUDITS = ['image-aspect-ratio', 'image-size-responsive'];

const PAGES = [
    ['home', '/'],
    ['show', '/show/9001'],
    ['season', '/show/9001/season/1'],
    ['episode', '/show/9001/season/2/episode/1'],
    ['search results', '/search?q=harbor'],
    ['terms of service', '/tos'],
];

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.xml': 'application/xml', '.woff2': 'font/woff2' };
// A flat grey 1280x720 picture (a few hundred bytes): big enough that Lighthouse does not flag images as too small for their slot
function flatPng(width, height, grey) {
    const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) { c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return c >>> 0; });
    const crc = (buffer) => { let c = 0xffffffff; for (const byte of buffer) { c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); } return (c ^ 0xffffffff) >>> 0; };
    const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); const out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4); return out; };
    const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; // 8-bit greyscale
    const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width, grey)]);
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))), chunk('IEND', Buffer.alloc(0))]);
}
const PICTURE = flatPng(1280, 720, 0x3a);

if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('No ./dist: run yarn build first.'); process.exit(2); }

const files = snapshot();
// Every deployed snapshot has the demo's example watchlist (scripts/demoWatchlist.mjs); with it the show page is laid out as in production
// (the "fixed example" note is there from the first paint), without it the page would change once the missing file is known
files['watchlist.json'] = { shows: [{ id: 9001, name: 'The Lighthouse Keepers' }, { id: 9002, name: 'Moonlit Bakery' }] };
const site = http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (!pathname.startsWith(`${BASE}/`)) { response.writeHead(404).end(); return; }
    const relative = decodeURIComponent(pathname.slice(BASE.length + 1));
    if (relative.startsWith('demo-data/')) {
        const data = files[relative.slice('demo-data/'.length)];
        if (data) { response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(data)); } else { response.writeHead(404).end('not in the demo'); }
        return;
    }
    let file = path.normalize(path.join(DIST, relative));
    if (!file.startsWith(DIST)) { response.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { file = path.join(DIST, 'index.html'); }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
});

// A throwaway certificate, so Chrome can fetch "https://image.tmdb.org/..." from this machine (see the Chrome flags below)
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost', '-keyout', path.join(temp, 'key.pem'), '-out', path.join(temp, 'cert.pem')], { stdio: 'ignore' });
const images = https.createServer({ key: fs.readFileSync(path.join(temp, 'key.pem')), cert: fs.readFileSync(path.join(temp, 'cert.pem')) }, (request, response) => {
    response.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000', 'access-control-allow-origin': '*' }).end(PICTURE);
});

const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const sitePort = await listen(site);
const imagePort = await listen(images);

const chrome = await launch({
    chromePath: chromium.executablePath(),
    chromeFlags: [
        '--headless=new', '--no-sandbox', '--ignore-certificate-errors',
        `--host-resolver-rules=MAP image.tmdb.org 127.0.0.1:${imagePort}, MAP i.ytimg.com 127.0.0.1:${imagePort}`,
    ],
});

fs.mkdirSync(REPORTS, { recursive: true });
const failures = [];
const warnings = [];
const rows = [];

try {
    for (const [name, route] of PAGES) {
        const url = `http://127.0.0.1:${sitePort}${BASE}${route}`;
        const run = await lighthouse(url, { port: chrome.port, output: ['html', 'json'], logLevel: 'error', formFactor: DESKTOP ? 'desktop' : 'mobile', screenEmulation: DESKTOP ? { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false } : undefined, throttlingMethod: 'simulate', skipAudits: SKIPPED_AUDITS });
        const { lhr } = run;
        const slug = name.replaceAll(' ', '-');
        fs.writeFileSync(path.join(REPORTS, `${slug}.html`), run.report[0]);
        fs.writeFileSync(path.join(REPORTS, `${slug}.json`), run.report[1]);

        if (lhr.runtimeError) { failures.push(`${name}: Lighthouse could not load the page (${lhr.runtimeError.message})`); continue; }
        const score = (id) => Math.round((lhr.categories[id].score ?? 0) * 100);
        const layoutShift = lhr.audits['cumulative-layout-shift'].numericValue ?? 0;
        rows.push({ page: name, performance: score('performance'), accessibility: score('accessibility'), 'best-practices': score('best-practices'), seo: score('seo'), LCP: `${(lhr.audits['largest-contentful-paint'].numericValue / 1000).toFixed(1)}s`, TBT: `${Math.round(lhr.audits['total-blocking-time'].numericValue)}ms`, CLS: layoutShift.toFixed(3) });

        for (const [category, minimum] of Object.entries(MINIMUM)) {
            if (lhr.categories[category].score < minimum) {
                const failed = Object.values(lhr.audits).filter((audit) => lhr.categories[category].auditRefs.some((ref) => ref.id === audit.id && ref.weight > 0) && audit.score !== null && audit.score < 1).map((audit) => audit.title);
                failures.push(`${name}: ${category} is ${score(category)}, needs ${minimum * 100}. Failing: ${failed.join('; ')}`);
            }
        }
        if (layoutShift > MAX_LAYOUT_SHIFT) { failures.push(`${name}: layout shift is ${layoutShift.toFixed(3)}, limit ${MAX_LAYOUT_SHIFT}`); }
        if (lhr.categories.performance.score < PERFORMANCE_WARNING) { warnings.push(`${name}: performance is ${score('performance')} (aim for ${PERFORMANCE_WARNING * 100}+)`); }
    }
} finally {
    await chrome.kill();
    site.close();
    images.close();
    fs.rmSync(temp, { recursive: true, force: true });
}

console.log(`\nLighthouse, ${DESKTOP ? 'desktop' : 'mobile'} settings (reports in ${path.relative(process.cwd(), REPORTS)}/)`);
console.table(rows);
for (const warning of warnings) { console.log(process.env.GITHUB_ACTIONS ? `::warning::${warning}` : `warning: ${warning}`); }
for (const failure of failures) { console.log(process.env.GITHUB_ACTIONS ? `::error::${failure}` : `FAIL: ${failure}`); }
process.exit(failures.length ? 1 : 0);
