import { createLocalStore } from './localStore';

/** How many searches are kept: the newest, one entry per text */
export const MAX_RECENT_SEARCHES = 10;
/** Longer text is not a search anyone wants to see again */
const MAX_LENGTH = 100;

const normalise = (text: string) => text.trim().replace(/\s+/g, ' ');
const same = (a: string, b: string) => normalise(a).toLocaleLowerCase() === normalise(b).toLocaleLowerCase();

/** The list with `query` at the top (an earlier entry for the same text is moved, not repeated). Blank text changes nothing. */
export function addRecentSearch(list: readonly string[], query: string): string[] {
    const text = normalise(query).slice(0, MAX_LENGTH);
    if (!text) { return [...list]; }
    return [text, ...list.filter((item) => !same(item, text))].slice(0, MAX_RECENT_SEARCHES);
}

export function removeRecentSearch(list: readonly string[], query: string): string[] {
    return list.filter((item) => !same(item, query));
}

/**
 * Turns what was found in storage into a valid list (newest first): version 1 only, text only, no blanks or repeats, capped.
 * Anything else (another version, a broken value) gives an empty list.
 */
export function readRecentSearches(parsed: unknown): string[] {
    if (!parsed || typeof parsed !== 'object' || (parsed as { v?: unknown }).v !== 1) { return []; }
    const items = (parsed as { items?: unknown }).items;
    if (!Array.isArray(items)) { return []; }
    const list: string[] = [];
    for (const item of items) {
        const text = typeof item === 'string' ? normalise(item).slice(0, MAX_LENGTH) : '';
        if (text && !list.some((other) => same(other, text))) { list.push(text); }
    }
    return list.slice(0, MAX_RECENT_SEARCHES);
}

const searches = createLocalStore<string[]>('recentSearches', readRecentSearches, [], (items) => ({ v: 1, items }));

/** On unless turned off in Settings: a stored '0' is off (like the other settings) */
const enabledFlag = createLocalStore<boolean>('recentSearchesEnabled', (parsed) => parsed !== 0 && parsed !== false, true, (on) => (on ? 1 : 0));

export const recentSearches = {
    /** Remembers a search, if the setting allows */
    add(query: string) {
        if (enabledFlag.get()) { searches.set(addRecentSearch(searches.get(), query)); }
    },
    remove(query: string) { searches.set(removeRecentSearch(searches.get(), query)); },
    clear() { searches.set([]); },
    setEnabled(on: boolean) {
        enabledFlag.set(on);
        // Turning it off also deletes what was saved
        if (!on) { searches.set([]); }
    },
};

/** What is saved (newest first), whether it is turned on, and the ways to change it */
export function useRecentSearches() {
    const items = searches.use();
    const enabled = enabledFlag.use();
    return { items: enabled ? items : [], enabled, ...recentSearches };
}
