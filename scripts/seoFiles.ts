import fs from 'node:fs';
import path from 'node:path';

/**
 * The pages a search engine can usefully list. Only the home page and the terms page: everything else (shows, seasons,
 * episodes) is built in the browser from TMDB data and, on GitHub Pages, an address typed in directly is answered with
 * a 404 status before the app redirects, so those pages cannot be indexed from here anyway.
 */
const PAGES = ['', 'tos'];

/** Writes dist/sitemap.xml with absolute addresses, from the site address (https://host) and the base path (/repo). */
export function writeSitemap(siteUrl: string, basePath: string, distDir: string) {
    const origin = siteUrl.replace(/\/+$/, '');
    const base = `/${basePath.replace(/^\/+|\/+$/g, '')}`.replace(/^\/$/, '');
    const urls = PAGES.map((page) => `  <url><loc>${origin}${base}/${page}</loc></url>`).join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
    fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml);
    console.log('✅ sitemap.xml has been generated');
}
