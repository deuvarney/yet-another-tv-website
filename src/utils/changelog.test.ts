import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHANGELOG, entryFor } from './changelog';

const packageVersion = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;
const changelogFile = readFileSync('CHANGELOG.md', 'utf8');

describe('the changelog', () => {
    it('starts with the version in package.json (bump both together)', () => {
        expect(CHANGELOG[0].version).toBe(packageVersion);
    });

    it('is in CHANGELOG.md too, with the same date', () => {
        for (const { version, date } of CHANGELOG) {
            expect(changelogFile, `CHANGELOG.md has no "## [${version}] - ${date}" heading`).toContain(`## [${version}] - ${date}`);
        }
    });

    it('lists each version once, newest first, with a few highlights', () => {
        const versions = CHANGELOG.map((entry) => entry.version);
        expect(new Set(versions).size).toBe(versions.length);
        const dates = CHANGELOG.map((entry) => entry.date);
        expect([...dates].sort().reverse()).toEqual(dates);
        for (const entry of CHANGELOG) {
            expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            expect(entry.highlights.length).toBeGreaterThan(0);
            expect(entry.highlights.length).toBeLessThanOrEqual(8);
        }
    });

    it('finds an entry by version', () => {
        expect(entryFor(packageVersion)?.version).toBe(packageVersion);
        expect(entryFor('0.0.1')).toBeUndefined();
    });
});
