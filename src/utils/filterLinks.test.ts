import { describe, expect, it } from 'vitest';
import { hasHomeFilterParams, parseHomeFilters, parseSearchFilters, writeHomeFilters, writeSearchFilters } from './filterLinks';

const params = (query: string) => new URLSearchParams(query);

describe('home filters in the address', () => {
    it('reads genres, languages and countries', () => {
        expect(parseHomeFilters(params('genres=18,35&lang=ko,EN&country=kr'))).toEqual({ genres: [18, 35], languages: ['ko', 'en'], countries: ['KR'] });
    });
    it('ignores what it does not know or cannot read', () => {
        expect(parseHomeFilters(params('genres=18,abc,999999,18&lang=korean,k&country=KOR,1'))).toEqual({ genres: [18], languages: [], countries: [] });
        expect(parseHomeFilters(params(''))).toEqual({ genres: [], languages: [], countries: [] });
    });
    it('writes them in a fixed order, and leaves other parameters alone', () => {
        const next = writeHomeFilters(params('utm=1'), { genres: [35, 18], languages: ['ko', 'en'], countries: ['KR'] });
        expect(next.toString()).toBe('utm=1&genres=18%2C35&lang=en%2Cko&country=KR');
    });
    it('writes nothing for an empty filter, removing what was there', () => {
        expect(writeHomeFilters(params('genres=18&lang=ko'), { genres: [], languages: [], countries: [] }).toString()).toBe('');
    });
    it('tells whether the address asks for any filter', () => {
        expect(hasHomeFilterParams(params('genres=18'))).toBe(true);
        expect(hasHomeFilterParams(params('x=1'))).toBe(false);
    });
});

describe('search filters in the address', () => {
    it('reads all of them', () => {
        expect(parseSearchFilters(params('q=bear&genres=18&decade=2020s,2010s&lang=en&rating=7&sort=rating'))).toEqual({ genres: [18], decades: ['2020s', '2010s'], languages: ['en'], minRating: 7, sort: 'rating' });
    });
    it('falls back to the defaults for values that are not choices', () => {
        expect(parseSearchFilters(params('q=bear&rating=9&sort=oldest&decade=nineties'))).toEqual({ genres: [], decades: [], languages: [], minRating: 0, sort: 'relevance' });
    });
    it('keeps the search text and writes only what differs from the defaults', () => {
        expect(writeSearchFilters(params('q=bear'), { genres: [], decades: [], languages: [], minRating: 0, sort: 'relevance' }).toString()).toBe('q=bear');
        expect(writeSearchFilters(params('q=bear'), { genres: [18], decades: ['2020s'], languages: ['en'], minRating: 7, sort: 'newest' }).toString()).toBe('q=bear&genres=18&decade=2020s&lang=en&rating=7&sort=newest');
    });
    it('a written address reads back the same', () => {
        const filters = { genres: [18, 35], decades: ['2010s', '2020s'], languages: ['en', 'ko'], minRating: 8, sort: 'rating' as const };
        expect(parseSearchFilters(writeSearchFilters(params('q=x'), filters))).toEqual(filters);
    });
});
