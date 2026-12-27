import { describe, expect, it } from 'vitest';
import { choiceSummary, hasCustomChoices, MIN_RATINGS, ratingChoices, sortChoices } from './searchChoices';

const t = (key: string, params?: Record<string, unknown>) => (params ? `${key}:${Object.values(params).join(',')}` : key);

describe('ratingChoices', () => {
    const options = ratingChoices(t as never);

    it('lists Any first, then each minimum rating', () => {
        expect(options.map((option) => option.value)).toEqual(MIN_RATINGS.map(String));
        expect(options[0]).toEqual({ value: '0', label: 'searchResults.any' });
        expect(options[2]).toEqual({ value: '7', label: 'searchResults.ratingMin:7', short: 'searchResults.ratingMin:7' });
    });
});

describe('sortChoices', () => {
    it('lists best match, highest rated and newest, the first being the default with no short form', () => {
        const options = sortChoices(t as never);
        expect(options.map((option) => option.value)).toEqual(['relevance', 'rating', 'newest']);
        expect(options[0].short).toBeUndefined();
        expect(options[1].short).toBe('searchResults.sortRatingShort');
        expect(options[2].short).toBe('searchResults.sortNewestShort');
    });
});

describe('choiceSummary', () => {
    const options = sortChoices(t as never);

    it('is not active, with no badge, on the default', () => {
        expect(choiceSummary(options, 'relevance', 'relevance')).toEqual({ label: 'searchResults.sortRelevance', short: undefined, isActive: false });
    });

    it('is active, with the short form, on anything else', () => {
        expect(choiceSummary(options, 'newest', 'relevance')).toEqual({ label: 'searchResults.sortNewest', short: 'searchResults.sortNewestShort', isActive: true });
    });

    it('falls back to the default for a value that is not listed', () => {
        expect(choiceSummary(options, 'oldest', 'relevance')).toEqual({ label: 'searchResults.sortRelevance', short: undefined, isActive: false });
    });

    it('works for ratings', () => {
        const ratings = ratingChoices(t as never);
        expect(choiceSummary(ratings, '8', '0')).toMatchObject({ label: 'searchResults.ratingMin:8', short: 'searchResults.ratingMin:8', isActive: true });
        expect(choiceSummary(ratings, '0', '0')).toMatchObject({ isActive: false });
    });
});

describe('hasCustomChoices', () => {
    const base = { genres: 0, decades: 0, languages: 0, minRating: 0, sort: 'relevance' as const };

    it('is false with everything at its default', () => {
        expect(hasCustomChoices(base)).toBe(false);
    });

    it.each([
        ['a genre', { genres: 1 }], ['a decade', { decades: 2 }], ['a language', { languages: 1 }],
        ['a minimum rating', { minRating: 7 }], ['a sort order', { sort: 'newest' as const }],
    ])('is true with %s chosen', (_name, change) => {
        expect(hasCustomChoices({ ...base, ...change })).toBe(true);
    });
});
