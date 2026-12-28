import {SHOW_FILTER_TYPE, Show} from '../../types/themoviedbTypes';
// import * as AC from './actionConstants';


import {createSlice} from '@reduxjs/toolkit';



export type PopularTvShowsType = {
    popularShows: Show[],
    isPopularShowsLoading: boolean,
    isPopularShowsLoaded: boolean,
    /** The last request for a page of Popular failed (offline, TMDB down): nothing more is asked until the visitor retries or the connection returns */
    isPopularShowsFailed: boolean,
    loadedPopularPages: number,

    apiKey: string,

    /** The TMDB language the loaded lists are in: asking in another one starts them over */
    contentLanguage: string,

    showType: SHOW_FILTER_TYPE,

    // TODO: Abstract this logic with TypeScript
    isTrendingShowsLoading: boolean,
    isTrendingShowsLoaded: boolean,
    isTrendingShowsFailed: boolean,
    trendingShows: Show[],
    // error: null, // no case for this yet
    loadedTrendingPages: number,


    currentShow: Show | null;

    showsFilter: {
        setOriginCountries: string[],
        setOriginalLanguages: string[],
        setGenres: number[],
    },
}

const initialState: PopularTvShowsType = {
    popularShows: [],
    isPopularShowsLoading: false,
    isPopularShowsLoaded: false,
    isPopularShowsFailed: false,
    loadedPopularPages: 0,

    apiKey: '',

    contentLanguage: '',

    showType: SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING,

    // TODO: Abstract this logic with TypeScript
    isTrendingShowsLoading: false,
    isTrendingShowsLoaded: false,
    isTrendingShowsFailed: false,
    trendingShows: [],
    // error: null, // no case for this yet

    loadedTrendingPages: 0,

    currentShow: null,
    showsFilter: {
        setOriginCountries: [],
        setOriginalLanguages: [],
        setGenres: [],
    },
};


const popularTvShowsSlice = createSlice({
    name: 'popularTvShows',
    initialState: initialState,
    reducers: {
        fetchPopularShows(state, /*action*/) {
            state.showType = SHOW_FILTER_TYPE.SHOW_TYPE_POPULAR;
            state.isPopularShowsLoading = true;
            state.isPopularShowsFailed = false;
        },
        fetchTrendingShows(state, /*action*/) {
            state.showType= SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING;
            state.isTrendingShowsLoading= true;
            state.isTrendingShowsFailed = false;
        },
        fetchPopularShowsFailure(state) {
            state.isPopularShowsLoading = false;
            state.isPopularShowsFailed = true;
        },
        fetchTrendingShowsFailure(state) {
            state.isTrendingShowsLoading = false;
            state.isTrendingShowsFailed = true;
        },
        clearShowsFailure(state) {
            state.isPopularShowsFailed = false;
            state.isTrendingShowsFailed = false;
        },
        fetchPopularShowsSuccess(state, action) {
            state.isPopularShowsLoaded = true;
            state.isPopularShowsLoading = false;
            state.popularShows = state.popularShows.concat(action.payload);
            state.loadedPopularPages = state.loadedPopularPages + 1;
        },
        fetchTrendingShowsSuccess(state, action) {
            state.isTrendingShowsLoaded = true;
            state.isTrendingShowsLoading = false;
            state.trendingShows = state.trendingShows.concat(action.payload);
            state.loadedTrendingPages = state.loadedTrendingPages + 1;
        },
        resetShowsForLanguage(state, action: {type: string, payload: string}) {
            state.contentLanguage = action.payload;
            state.popularShows = [];
            state.isPopularShowsLoading = false;
            state.isPopularShowsLoaded = false;
            state.loadedPopularPages = 0;
            state.isPopularShowsFailed = false;
            state.isTrendingShowsFailed = false;
            state.trendingShows = [];
            state.isTrendingShowsLoading = false;
            state.isTrendingShowsLoaded = false;
            state.loadedTrendingPages = 0;
        },
        setShowType(state, action) {
            state.showType = action.payload;
        },

        setCurrentShow(state, action) {
            state.currentShow = action.payload;
        },

        setOriginCountriesFilter(state, action: {type: string, payload: string[]}) {
            state.showsFilter.setOriginCountries = Array.from(action.payload);
        },

        setOriginalLanguagesFilter(state, action: {type: string, payload: string[]}) {
            state.showsFilter.setOriginalLanguages = Array.from(action.payload);
        },

        setGenresFilter(state, action: {type: string, payload: number[]}) {
            state.showsFilter.setGenres = action.payload;
        },
    },
});

export const {
    fetchPopularShows,
    fetchTrendingShows,
    fetchPopularShowsSuccess,
    fetchTrendingShowsSuccess,
    fetchPopularShowsFailure,
    fetchTrendingShowsFailure,
    clearShowsFailure,
    setShowType,
    setCurrentShow,
    setOriginCountriesFilter,
    setOriginalLanguagesFilter,
    resetShowsForLanguage,
    setGenresFilter,
} = popularTvShowsSlice.actions;
export default popularTvShowsSlice.reducer;


