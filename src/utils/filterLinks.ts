import { genreMessageKeys } from '@/constants/tvGenreMappings';
import { DEFAULT_MIN_RATING, DEFAULT_SORT, MIN_RATINGS, type SortOrder } from './searchChoices';

/**
 * Filters in the address, so a filtered list can be shared, bookmarked and survives a reload. Values are the stable ones (TMDB genre
 * ids, language and country codes), never the words shown, so a link means the same in every language of the site. Unknown or
 * malformed values are ignored.
 *
 *   home:    /?genres=18,35&lang=ko&country=KR
 *   search:  /search?q=bear&genres=18&decade=2020s&lang=en&rating=7&sort=rating
 */

const LANGUAGE = /^[a-z]{2,3}$/;
const COUNTRY = /^[A-Z]{2}$/;
const DECADE = /^\d{3}0s$/;
const SORTS: SortOrder[] = ['relevance', 'rating', 'newest'];
/** The filter parameters of the home list and the results page: everything else in the address (like `q`) is left alone */
const HOME_KEYS = ['genres', 'lang', 'country'];
const SEARCH_KEYS = ['genres', 'decade', 'lang', 'rating', 'sort'];

const list = (params: URLSearchParams, key: string) => (params.get(key) ?? '').split(',').map((value) => value.trim()).filter(Boolean);
const unique = <T>(values: T[]) => Array.from(new Set(values));

function parseGenres(params: URLSearchParams): number[] {
    return unique(list(params, 'genres').filter((id) => id in genreMessageKeys).map(Number));
}

export interface HomeFilters { genres: number[]; languages: string[]; countries: string[] }

export function parseHomeFilters(params: URLSearchParams): HomeFilters {
    return {
        genres: parseGenres(params),
        languages: unique(list(params, 'lang').map((code) => code.toLowerCase()).filter((code) => LANGUAGE.test(code))),
        countries: unique(list(params, 'country').map((code) => code.toUpperCase()).filter((code) => COUNTRY.test(code))),
    };
}

/** Whether the address asks for any home filter at all (an address with none must not clear the filters held in the app) */
export function hasHomeFilterParams(params: URLSearchParams) {
    return HOME_KEYS.some((key) => params.has(key));
}

function withKeys(params: URLSearchParams, keys: string[], values: Record<string, string>) {
    const next = new URLSearchParams(params);
    keys.forEach((key) => next.delete(key));
    // Written in a fixed order, so the same filters always make the same address
    keys.forEach((key) => { if (values[key]) { next.set(key, values[key]); } });
    return next;
}

const sortedNumbers = (values: number[]) => [...values].sort((a, b) => a - b).join(',');
const sortedText = (values: string[]) => [...values].sort().join(',');

export function writeHomeFilters(params: URLSearchParams, filters: HomeFilters) {
    return withKeys(params, HOME_KEYS, { genres: sortedNumbers(filters.genres), lang: sortedText(filters.languages), country: sortedText(filters.countries) });
}

export interface SearchFilters { genres: number[]; decades: string[]; languages: string[]; minRating: number; sort: SortOrder }

export function parseSearchFilters(params: URLSearchParams): SearchFilters {
    const rating = Number(params.get('rating'));
    const sort = params.get('sort') as SortOrder;
    return {
        genres: parseGenres(params),
        decades: unique(list(params, 'decade').filter((decade) => DECADE.test(decade))),
        languages: unique(list(params, 'lang').map((code) => code.toLowerCase()).filter((code) => LANGUAGE.test(code))),
        minRating: MIN_RATINGS.includes(rating) ? rating : DEFAULT_MIN_RATING,
        sort: SORTS.includes(sort) ? sort : DEFAULT_SORT,
    };
}

export function writeSearchFilters(params: URLSearchParams, filters: SearchFilters) {
    return withKeys(params, SEARCH_KEYS, {
        genres: sortedNumbers(filters.genres),
        decade: sortedText(filters.decades),
        lang: sortedText(filters.languages),
        rating: filters.minRating !== DEFAULT_MIN_RATING ? String(filters.minRating) : '',
        sort: filters.sort !== DEFAULT_SORT ? filters.sort : '',
    });
}
