/**
 * Serves ./dist the way GitHub Pages serves a project site, so the tests exercise the real deep-link mechanism
 * (an unknown address gets 404.html with status 404, and that page redirects into the app). `vite preview` would
 * quietly answer every address with index.html and hide a broken 404.html.
 *
 *   node e2e/support/pagesServer.mjs        (PORT, BASE_PATH and DIST_DIR can be set; build first: yarn build)
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PORT || 4173);
const BASE = (process.env.BASE_PATH || '/yet-another-tv-website').replace(/\/+$/, '');
const DIST = path.resolve(process.env.DIST_DIR || path.join(import.meta.dirname, '../../dist')); // DIST_DIR: serve a copy (the update test changes one)

const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
    '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function send(response, status, file) {
    response.writeHead(status, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
}

http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const missing = path.join(DIST, '404.html');
    if (pathname !== BASE && !pathname.startsWith(`${BASE}/`)) {
        response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
        return;
    }
    let file = path.normalize(path.join(DIST, pathname.slice(BASE.length)));
    if (!file.startsWith(DIST)) { response.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) { file = path.join(file, 'index.html'); }
    if (fs.existsSync(file)) { send(response, 200, file); } else { send(response, 404, missing); }
}).listen(PORT, '127.0.0.1', () => console.log(`Serving ${DIST} at http://127.0.0.1:${PORT}${BASE}/`));
