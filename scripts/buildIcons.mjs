#!/usr/bin/env node
/**
 * Draws the site's icons and social preview image from the "Y" of the YATW logo (src/assets/yatwLogo.tsx) into public/.
 * The results are committed, so this only needs to run when the artwork changes:
 *
 *   yarn build:icons        (uses the Chromium that Playwright installs: yarn playwright install chromium)
 *
 * Files: icon.svg (modern browsers), favicon.ico (16, 32, 48), apple-touch-icon.png (180, opaque),
 * icon-192.png, icon-512.png, icon-maskable-512.png (art inside the central 80%, for installed apps), og-image.png (1200x630).
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve(import.meta.dirname, '../public');

// The Y of the logo (viewBox of the whole wordmark is "16 0 96 32"); its bounding box is x 4.864, y 0, 26.448 wide, 33.648 tall
const Y_PATH = 'M31.312,0l-2.976,0l0,3.552q0,4.416-3.072,7.392q-3.024,2.88-7.2,2.88q-4.464,0-7.344-2.88t-2.88-7.392l0-3.552l-2.976,0l0,3.552q0,5.376,3.264,9.12q3.216,3.792,8.16,4.128l0,16.848l3.024,0l0-16.848q5.04-0.384,8.496-4.128q3.504-3.744,3.504-9.12l0-3.552z';
const Y_BOX = { x: 4.864, y: 0, w: 26.448, h: 33.648 };
const WORDMARK = [
    'M31.312,0l-2.976,0l0,3.552q0,4.416-3.072,7.392q-3.024,2.88-7.2,2.88q-4.464,0-7.344-2.88t-2.88-7.392l0-3.552l-2.976,0l0,3.552q0,5.376,3.264,9.12q3.216,3.792,8.16,4.128l0,16.848l3.024,0l0-16.848q5.04-0.384,8.496-4.128q3.504-3.744,3.504-9.12l0-3.552z M50.84032,-0.192q-5.376,0-9.024,3.888q-3.6,3.84-3.6,9.36l0,20.544l3.024,0l0-15.072l19.296,0l0,15.072l3.024,0l0-20.544q0-5.52-3.6-9.36q-3.744-3.888-9.12-3.888z M60.53632,15.552l-19.296,0l0-2.496q0-4.128,2.784-7.152q2.832-3.072,6.816-3.072t6.912,3.072q2.784,3.024,2.784,7.152l0,2.496z',
    'M82.6,1.6l-17.344,0l0,1.952l7.872,0l0,20.512l1.984,0l0-20.512l7.488,0l0-1.952z M119.90688,1.6l-2.016,0l0,13.6q0,2.688-2.048,4.736t-4.736,2.048t-4.736-2.048t-2.048-4.736l0-13.6l-2.016,0l0,13.6q0,2.688-2.048,4.736q-2.112,2.048-4.768,2.048q-2.688,0-4.736-2.048t-2.048-4.736l0-13.6l-2.016,0l0,13.6q0,3.552,2.624,6.176t6.176,2.624q2.432,0,4.576-1.344q2.112-1.312,3.04-3.424q1.152,2.048,3.392,3.424q2.176,1.344,4.608,1.344q3.584,0,6.208-2.624q2.592-2.592,2.592-6.176l0-13.6z',
];

/** The tile: blue gradient, white Y. `rounded` false gives a full-bleed square (maskable and Apple icons get cropped by the OS). */
function tileSvg({ rounded, artScale }) {
    const s = (512 * artScale) / (Y_BOX.h + 2.6); // + the stroke added below
    const tx = 256 - (Y_BOX.x + Y_BOX.w / 2) * s;
    const ty = 256 - (Y_BOX.y + Y_BOX.h / 2) * s;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5aa9f5"/><stop offset="1" stop-color="#2b76cf"/></linearGradient></defs>
  <rect width="512" height="512" ${rounded ? 'rx="112" ' : ''}fill="url(#g)"/>
  <!-- the logo is drawn with thin lines, which disappear at 16px: thicken the Y with a stroke -->
  <path fill="#fff" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})" d="${Y_PATH}"/>
</svg>`;
}

const ogHtml = `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0}
  body{width:1200px;height:630px;box-sizing:border-box;padding:70px 80px;display:flex;flex-direction:column;justify-content:space-between;
    background:radial-gradient(900px 500px at 85% 0%,#2f4f87 0%,transparent 60%),linear-gradient(135deg,#262a38 0%,#1c1f2b 100%);
    color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
  h1{font-size:84px;line-height:1.05;margin:0;font-weight:800;letter-spacing:-1px}
  p{font-size:36px;line-height:1.35;margin:22px 0 0;color:#c4c9d6;max-width:900px}
  .row{display:flex;align-items:center;gap:22px;font-size:30px;color:#98caf9}
  .pill{background:#2b76cf;color:#fff;border-radius:999px;padding:8px 22px;font-weight:700}
  svg{height:96px;width:288px;align-self:flex-start}
</style>
<svg viewBox="16 0 96 32">${WORDMARK.map((d) => `<path fill="#fff" d="${d}"/>`).join('')}</svg>
<div><h1>Yet Another TV Website</h1><p>Browse trending and popular TV shows, seasons and episodes, with a saved TMDB demo so no key is needed.</p></div>
<div class="row"><span class="pill">Demo</span><span>deuvarney.github.io/yet-another-tv-website</span></div>`;

/** A PNG-in-ICO file holding the given square PNG images (browsers have read these since Vista). */
function ico(images) {
    const header = Buffer.alloc(6);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(images.length, 4);
    let offset = 6 + images.length * 16;
    const entries = images.map(({ size, png }) => {
        const entry = Buffer.alloc(16);
        entry.writeUInt8(size >= 256 ? 0 : size, 0);
        entry.writeUInt8(size >= 256 ? 0 : size, 1);
        entry.writeUInt16LE(1, 4);
        entry.writeUInt16LE(32, 6);
        entry.writeUInt32LE(png.length, 8);
        entry.writeUInt32LE(offset, 12);
        offset += png.length;
        return entry;
    });
    return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
try {
    const page = await browser.newPage();
    const render = async (html, size, { omitBackground = false } = {}) => {
        await page.setViewportSize({ width: size.width, height: size.height });
        await page.setContent(html);
        return page.screenshot({ omitBackground, clip: { x: 0, y: 0, ...size } });
    };
    const svgPage = (svg, px) => `<style>html,body{margin:0;background:transparent}svg{display:block;width:${px}px;height:${px}px}</style>${svg}`;

    const rounded = tileSvg({ rounded: true, artScale: 0.66 });
    const flat = tileSvg({ rounded: false, artScale: 0.66 });
    const maskable = tileSvg({ rounded: false, artScale: 0.5 }); // inside the central 80% (safe zone) with room to spare

    await writeFile(path.join(OUT, 'icon.svg'), rounded);
    await writeFile(path.join(OUT, 'apple-touch-icon.png'), await render(svgPage(flat, 180), { width: 180, height: 180 }));
    await writeFile(path.join(OUT, 'icon-192.png'), await render(svgPage(rounded, 192), { width: 192, height: 192 }, { omitBackground: true }));
    await writeFile(path.join(OUT, 'icon-512.png'), await render(svgPage(rounded, 512), { width: 512, height: 512 }, { omitBackground: true }));
    await writeFile(path.join(OUT, 'icon-maskable-512.png'), await render(svgPage(maskable, 512), { width: 512, height: 512 }));
    const sizes = [16, 32, 48];
    const pngs = [];
    for (const size of sizes) { pngs.push({ size, png: await render(svgPage(rounded, size), { width: size, height: size }, { omitBackground: true }) }); }
    await writeFile(path.join(OUT, 'favicon.ico'), ico(pngs));
    await writeFile(path.join(OUT, 'og-image.png'), await render(ogHtml, { width: 1200, height: 630 }));
    console.log('Wrote icon.svg, favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png, og-image.png to public/');
} finally {
    await browser.close();
}
