import { describe, expect, it } from 'vitest';
import type { RootState } from '@/store/configureStore';
import { SHOW_FILTER_TYPE, type Show } from '@/types/themoviedbTypes';
import reducer, { fetchPopularShowsSuccess, fetchTrendingShowsSuccess, setGenresFilter, setOriginCountriesFilter, setOriginalLanguagesFilter, setShowType } from './reducer';
import { selectAvailableGenreIds, selectAvailableOriginCountries, selectFilteredShows, selectShows } from './selectors';

const show = (id: number, origin_country: string[], original_language: string, genre_ids: number[]) =>
    ({ id, name: `Show ${id}`, origin_country, original_language, genre_ids }) as unknown as Show;

const SHOWS = [
    show(1, ['US'], 'en', [18, 80]),
    show(2, ['GB'], 'en', [35]),
    show(3, ['KR'], 'ko', [18]),
    show(4, ['US', 'CA'], 'en', [35, 18]),
];

/** The state after the app loaded some trending shows and the viewer picked filters */
function stateWith(filters: { countries?: string[]; languages?: string[]; genres?: number[] } = {}, showType = SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING) {
    let popularTvShows = reducer(undefined, fetchTrendingShowsSuccess(SHOWS));
    popularTvShows = reducer(popularTvShows, setShowType(showType));
    popularTvShows = reducer(popularTvShows, setOriginCountriesFilter(filters.countries ?? []));
    popularTvShows = reducer(popularTvShows, setOriginalLanguagesFilter(filters.languages ?? []));
    popularTvShows = reducer(popularTvShows, setGenresFilter(filters.genres ?? []));
    return { popularTvShows } as unknown as RootState;
}
const ids = (state: RootState) => selectFilteredShows(state).map((s) => s.id);

describe('home filters', () => {
    it('show everything when nothing is selected', () => {
        expect(ids(stateWith())).toEqual([1, 2, 3, 4]);
    });
    it('filter by country (a show with several countries matches any of them)', () => {
        expect(ids(stateWith({ countries: ['CA'] }))).toEqual([4]);
        expect(ids(stateWith({ countries: ['GB', 'KR'] }))).toEqual([2, 3]);
    });
    it('filter by original language', () => {
        expect(ids(stateWith({ languages: ['ko'] }))).toEqual([3]);
    });
    it('filter by genre (any of the selected genres)', () => {
        expect(ids(stateWith({ genres: [80] }))).toEqual([1]);
        expect(ids(stateWith({ genres: [35, 80] }))).toEqual([1, 2, 4]);
    });
    it('combine the three filters with AND', () => {
        expect(ids(stateWith({ countries: ['US'], languages: ['en'], genres: [35] }))).toEqual([4]);
        expect(ids(stateWith({ countries: ['KR'], languages: ['en'] }))).toEqual([]);
    });
    it('treat "everything selected" the same as no filter, and give back the same list', () => {
        const state = stateWith({ countries: ['US', 'GB', 'KR', 'CA'], languages: ['en', 'ko'], genres: ['18', '80', '35'].map(Number) });
        expect(selectFilteredShows(state)).toBe(selectShows(state));
    });
    it('list what can be chosen from the shows that are loaded', () => {
        const state = stateWith();
        expect([...selectAvailableOriginCountries(state)].sort()).toEqual(['CA', 'GB', 'KR', 'US']);
        expect([...selectAvailableGenreIds(state)].sort()).toEqual(['18', '35', '80']);
    });
});

describe('popular vs trending', () => {
    it('shows the list that is selected, and keeps pages in arrival order', () => {
        let popular = reducer(undefined, fetchPopularShowsSuccess([SHOWS[0]]));
        popular = reducer(popular, fetchPopularShowsSuccess([SHOWS[1]]));
        popular = reducer(popular, setShowType(SHOW_FILTER_TYPE.SHOW_TYPE_POPULAR));
        const state = { popularTvShows: popular } as unknown as RootState;
        expect(selectShows(state).map((s) => s.id)).toEqual([1, 2]);
        expect(popular.loadedPopularPages).toBe(2);
        expect(popular.isPopularShowsLoaded).toBe(true);
        expect(popular.trendingShows).toEqual([]);
    });
});
