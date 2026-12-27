/**
 * Decides whether the weekly check (.github/workflows/refresh-demo.yml) should redeploy to rebuild the demo snapshot.
 * It needs no TMDB key and makes no TMDB request: it only reads what is already published.
 *
 *   node scripts/demoRefresh.mjs
 *     CACHE_PRESENT   'true' when an Actions cache entry exists for the current key (the workflow looks it up with `gh cache list`)
 *     MAX_AGE_DAYS    the oldest `generatedAt` of the live snapshot that still counts as fresh (default 8)
 *     META_URL        optional: where to read the live meta.json (default: built from .env.production, see liveMetaUrl)
 *   Writes `refresh=true|false` and `reason=...` to GITHUB_OUTPUT and a short report to GITHUB_STEP_SUMMARY. Exits 1 (so the
 *   run fails and shows) when it cannot tell, e.g. the site answers with a server error: a check that guesses could rebuild
 *   blindly or leave old data without anyone noticing.
 */
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const DEFAULT_MAX_AGE_DAYS = 8;
const DAY_MS = 86_400_000;

/**
 * @param {{ cachePresent: boolean, generatedAt: string | null | undefined, now: Date, maxAgeDays?: number }} input
 *   generatedAt: `generatedAt` of the live meta.json; null/undefined when the site has no snapshot (no meta.json).
 * @returns {{ refresh: boolean, reasons: string[], summary: string }}
 */
export function decideRefresh({ cachePresent, generatedAt, now, maxAgeDays = DEFAULT_MAX_AGE_DAYS }) {
    const reasons = [];
    if (!cachePresent) { reasons.push('no Actions cache entry for the current key (evicted, never saved, or a new week or script version)'); }

    if (generatedAt === null || generatedAt === undefined) {
        reasons.push('the live site has no demo snapshot');
    } else {
        const generated = new Date(generatedAt);
        if (Number.isNaN(generated.getTime())) {
            reasons.push(`the live snapshot's generatedAt is not a date (${JSON.stringify(String(generatedAt)).slice(0, 40)})`);
        } else {
            const ageDays = (now.getTime() - generated.getTime()) / DAY_MS;
            if (ageDays > maxAgeDays) { reasons.push(`the live snapshot is ${ageDays.toFixed(1)} days old (more than ${maxAgeDays})`); }
        }
    }

    if (reasons.length > 0) {
        return { refresh: true, reasons, summary: `Refresh needed: ${reasons.join('; ')}.` };
    }
    const ageDays = (now.getTime() - new Date(generatedAt).getTime()) / DAY_MS;
    return {
        refresh: false,
        reasons,
        summary: `Nothing to do: the cache entry for the current key exists and the live snapshot is ${Math.max(0, ageDays).toFixed(1)} days old (limit ${maxAgeDays}).`,
    };
}

/** Parses the numeric setting, refusing nonsense (a typo must not turn into "always stale" or "never stale"). */
export function parseMaxAgeDays(value) {
    if (value === undefined || value === '') { return DEFAULT_MAX_AGE_DAYS; }
    const days = Number(value);
    if (!Number.isFinite(days) || days <= 0) { throw new Error(`MAX_AGE_DAYS must be a positive number, got ${JSON.stringify(value)}`); }
    return days;
}

/** The public address of the snapshot's meta.json, from the same two settings the build uses (no repository name in code). */
export function liveMetaUrl(envFileContent) {
    const read = (name) => envFileContent.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1].trim();
    const site = read('VITE_SITE_URL');
    const base = read('VITE_WEB_BASEPATH');
    if (!site || base === undefined) { throw new Error('VITE_SITE_URL or VITE_WEB_BASEPATH is missing from .env.production'); }
    return `${site.replace(/\/+$/, '')}/${base.replace(/^\/+|\/+$/g, '')}/demo-data/meta.json`.replace(/([^:])\/{2,}/g, '$1/');
}

async function readLiveGeneratedAt(url) {
    const response = await fetch(`${url}?check=${Date.now()}`, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(30_000) });
    // GitHub Pages answers 404 for a file that is not there (a deploy without a snapshot): that is an answer, not a failure
    if (response.status === 404) { return null; }
    if (!response.ok) { throw new Error(`${url} answered HTTP ${response.status}`); }
    const meta = await response.json();
    return typeof meta?.generatedAt === 'string' ? meta.generatedAt : '';
}

async function main() {
    const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
    const url = process.env.META_URL || liveMetaUrl(readFileSync(path.join(root, '.env.production'), 'utf8'));
    const maxAgeDays = parseMaxAgeDays(process.env.MAX_AGE_DAYS);
    const cachePresent = process.env.CACHE_PRESENT === 'true';
    const generatedAt = await readLiveGeneratedAt(url);
    const decision = decideRefresh({ cachePresent, generatedAt, now: new Date(), maxAgeDays });

    console.log(decision.summary);
    if (process.env.GITHUB_OUTPUT) { appendFileSync(process.env.GITHUB_OUTPUT, `refresh=${decision.refresh}\n`); }
    if (process.env.GITHUB_STEP_SUMMARY) {
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
            '### Demo snapshot check',
            '',
            `- Cache entry for the current key: ${cachePresent ? 'present' : 'missing'}`,
            `- Live snapshot generated at: ${generatedAt ?? 'none (no meta.json)'}`,
            `- Oldest fresh age: ${maxAgeDays} days`,
            `- Decision: **${decision.refresh ? 'refresh' : 'leave as it is'}**`,
            '',
            decision.summary,
            '',
        ].join('\n'));
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((error) => {
        console.error(`::error::Could not decide: ${error.message}`);
        process.exit(1);
    });
}
