import { describe, expect, it } from 'vitest';
import { addRecentSearch, MAX_RECENT_SEARCHES, readRecentSearches, removeRecentSearch } from './recentSearches';

describe('recent searches', () => {
    it('puts the newest first', () => {
        expect(addRecentSearch(['bear'], 'dark')).toEqual(['dark', 'bear']);
    });
    it('moves a repeated search to the top instead of listing it twice, ignoring case and spacing', () => {
        expect(addRecentSearch(['dark', 'bear', 'lost'], '  Bear ')).toEqual(['Bear', 'dark', 'lost']);
        expect(addRecentSearch(['the  bear'], 'THE BEAR')).toEqual(['THE BEAR']);
    });
    it('ignores blank text', () => {
        expect(addRecentSearch(['bear'], '   ')).toEqual(['bear']);
    });
    it('keeps only the newest ones', () => {
        const many = Array.from({ length: MAX_RECENT_SEARCHES }, (_, i) => `show ${i}`);
        const next = addRecentSearch(many, 'new');
        expect(next).toHaveLength(MAX_RECENT_SEARCHES);
        expect(next[0]).toBe('new');
        expect(next).not.toContain(`show ${MAX_RECENT_SEARCHES - 1}`);
    });
    it('cuts text that is far too long', () => {
        expect(addRecentSearch([], 'a'.repeat(500))[0]).toHaveLength(100);
    });
    it('removes one entry', () => {
        expect(removeRecentSearch(['dark', 'bear'], 'DARK')).toEqual(['bear']);
    });
});

describe('reading what is stored', () => {
    it('reads a version 1 record', () => {
        expect(readRecentSearches({ v: 1, items: ['dark', 'bear'] })).toEqual(['dark', 'bear']);
    });
    it('drops entries that are not text, blanks and repeats', () => {
        expect(readRecentSearches({ v: 1, items: ['dark', 5, null, '  ', 'Dark', { a: 1 }, 'bear'] })).toEqual(['dark', 'bear']);
    });
    it('gives an empty list for another version or a broken value, never an error', () => {
        for (const bad of [null, undefined, 'text', 7, [], { v: 2, items: ['dark'] }, { v: 1 }, { v: 1, items: 'dark' }]) {
            expect(readRecentSearches(bad)).toEqual([]);
        }
    });
    it('caps what was stored', () => {
        const items = Array.from({ length: 50 }, (_, i) => `show ${i}`);
        expect(readRecentSearches({ v: 1, items })).toHaveLength(MAX_RECENT_SEARCHES);
    });
});
