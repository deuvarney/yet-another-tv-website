/**
 * The key of the demo snapshot's Actions cache: `demo-data-<hash of scripts/buildDemoData.mjs>-<ISO week>`.
 *
 * It lives here, and only here, because two workflows need the same answer: deploy.yml (to restore and save the cache) and
 * refresh-demo.yml (to ask whether an entry for it still exists). Change how the key is made in this file and both follow.
 *
 *   node scripts/demoCacheKey.mjs     prints the key; with GITHUB_OUTPUT set (in Actions) it also writes `key=<key>` there
 */
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'buildDemoData.mjs');

/** ISO 8601 week as `YYYY-Www`, in UTC (what `date -u +%G-W%V` prints). The week starts on Monday and belongs to the year of its Thursday. */
export function isoWeek(date) {
    const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7)); // the Thursday of this week
    const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
    const week = Math.ceil(((day.getTime() - yearStart) / 86400000 + 1) / 7);
    return `${day.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** What the `hashFiles('<one file>')` expression gives: sha256 of the sha256 digest of the file's bytes, in hex. */
export function hashOneFile(content) {
    const fileDigest = createHash('sha256').update(content).digest();
    return createHash('sha256').update(fileDigest).digest('hex');
}

export function demoCacheKey(scriptContent, date) {
    return `demo-data-${hashOneFile(scriptContent)}-${isoWeek(date)}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const key = demoCacheKey(readFileSync(SCRIPT), new Date());
    console.log(key);
    if (process.env.GITHUB_OUTPUT) { appendFileSync(process.env.GITHUB_OUTPUT, `key=${key}\n`); }
}
