import { createLocalStore } from './localStore';

/** The version whose "What's new" this visitor has been shown (or has arrived on), kept on this device */
export const LAST_SEEN_KEY = 'lastSeenVersion';
export const lastSeenVersion = createLocalStore<string>(LAST_SEEN_KEY, (parsed) => (typeof parsed === 'string' ? parsed : ''), '');

/** What the site saves in this browser. Any of them means the visitor has been here before (the dialog has no version to compare with yet, the first time it exists) */
const SAVED_KEYS = [
    'language', 'tmdbApiKey', 'watchlist', 'recentSearches', 'recentSearchesEnabled', 'calendarView', 'calmMode',
    'isYoutubeEnabled', 'isHomeFiltersEnabled', 'isSeasonRatingsEnabled', 'keyboardShortcutsEnabled',
];

export function hasUsedBefore(): boolean {
    try { return SAVED_KEYS.some((key) => localStorage.getItem(key) !== null); } catch { return false; }
}

/**
 * Whether to open "What's new" by itself: only when there is something to say about this version, and only for someone who
 * has been here before (a first visit has nothing to catch up on, so it is just recorded). Somebody who saw an earlier version
 * is always shown the new one.
 */
export function shouldShowWhatsNew({ lastSeen, current, hasEntry, usedBefore }: { lastSeen: string; current: string; hasEntry: boolean; usedBefore: boolean }): boolean {
    if (!hasEntry || lastSeen === current) { return false; }
    return lastSeen !== '' || usedBefore;
}
