import type { MessageKey } from '@/i18n';

/**
 * What the "What's new" dialog shows: the highlights of each version, for visitors (the whole list of changes is CHANGELOG.md).
 * Newest first. Keep to a handful of things a visitor would notice, each with a title and one sentence, and add their texts to
 * every language before the release (README, "Before a release"). A version with no entry here shows no dialog.
 * `src/utils/changelog.test.ts` checks that the newest entry is the version in package.json, and that CHANGELOG.md has it too.
 */
export type HighlightIcon = 'calendar' | 'key' | 'offline' | 'languages' | 'keyboard' | 'calm';

export interface Highlight {
    icon: HighlightIcon;
    title: MessageKey;
    text: MessageKey;
}

export interface ChangelogEntry {
    version: string;
    /** "YYYY-MM-DD" */
    date: string;
    highlights: Highlight[];
}

export const CHANGELOG: ChangelogEntry[] = [
    {
        version: '1.0.0',
        date: '2026-12-31',
        highlights: [
            { icon: 'calendar', title: 'whatsNew.v1.watchlist.title', text: 'whatsNew.v1.watchlist.text' },
            { icon: 'key', title: 'whatsNew.v1.demo.title', text: 'whatsNew.v1.demo.text' },
            { icon: 'offline', title: 'whatsNew.v1.offline.title', text: 'whatsNew.v1.offline.text' },
            { icon: 'languages', title: 'whatsNew.v1.languages.title', text: 'whatsNew.v1.languages.text' },
            { icon: 'keyboard', title: 'whatsNew.v1.navigate.title', text: 'whatsNew.v1.navigate.text' },
            { icon: 'calm', title: 'whatsNew.v1.calm.title', text: 'whatsNew.v1.calm.text' },
        ],
    },
];

/** The entry for a version, if there is one */
export function entryFor(version: string): ChangelogEntry | undefined {
    return CHANGELOG.find((entry) => entry.version === version);
}
