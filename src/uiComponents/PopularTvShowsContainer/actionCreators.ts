import {selectIsPopularShowsFailed, selectIsTrendingShowsFailed, selectShowsContentLanguage, selectCurrentShowType, selectIsPopularShowsLoading, selectIsTrendingShowsLoading, selectPopularShows, selectPopularShowsLoadedPages, selectTrendingShows, selectTrendingShowsLoadedPages} from './selectors';
import {SHOW_FILTER_TYPE} from '@/types/themoviedbTypes';
import {clearShowsFailure, fetchPopularShowsFailure, fetchTrendingShowsFailure, resetShowsForLanguage, fetchPopularShows, fetchPopularShowsSuccess, fetchTrendingShows, fetchTrendingShowsSuccess, setCurrentShow, setGenresFilter, setOriginalLanguagesFilter, setOriginCountriesFilter, setShowType} from './reducer';
import type {DispatchThunk} from '@/hooks/redux';
import { MovieDb } from '@/services/theMovieDbApi';
import { languageOf } from '@/services/tmdbLanguage';

// Some API endpoints (e.g. a custom proxy) return the bare array instead of `{ results: [] }`
function extractResults<T>(response: { results?: T[] } | T[] | undefined): T[] {
    return (Array.isArray(response) ? response : response?.results) ?? [];
}

/** The lists held in the store are in one language: when the client asks for another, they are dropped and load again from the first page */
const startOverForLanguage: DispatchThunk<string> = (language) => (dispatch, getState) => {
    if (selectShowsContentLanguage(getState()) !== language) {
        dispatch(resetShowsForLanguage(language));
    }
};

export const updateSelectedShowType: DispatchThunk<{selectedShowType:SHOW_FILTER_TYPE, tmdbInstance: MovieDb}> = ({selectedShowType, tmdbInstance}) => (
    (dispatch, getState) => {
        const currentShowType = selectCurrentShowType(getState());
        if (currentShowType === selectedShowType) {
            return;
        }

        dispatch(setShowType(selectedShowType));

        let dispatchee;
        switch (selectedShowType) {
        case SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING:
            dispatchee = getTrendingShows;
            break;
        default:
            dispatchee = getPopularShows;
        }
        dispatch(dispatchee(tmdbInstance));
    }
);

export const getPopularShows: DispatchThunk<MovieDb> = (tmdbInstance: MovieDb) => (
    (dispatch, getState) => {
        const language = languageOf(tmdbInstance);
        dispatch(startOverForLanguage(language));
        const loadedPagesCount = selectPopularShowsLoadedPages(getState());

        // After a failure nothing is asked again by itself (scrolling would repeat the request): see retryShows
        if (selectIsPopularShowsLoading(getState()) || selectIsPopularShowsFailed(getState())) {
            return;
        }
        dispatch(fetchPopularShows());

        tmdbInstance.tvPopular({page: loadedPagesCount+1}).then((result) => {
            // The language was changed while this was on its way: its shows are in the old one
            if (selectShowsContentLanguage(getState()) !== language) { return; }
            const loadedPopularShows = selectPopularShows(getState());
            const newShows = extractResults(result).filter((newTrendingShow)=> {
                const showAlreadyLoaded = loadedPopularShows.find((loadedShow) => {
                    return loadedShow.id === newTrendingShow.id
                })
                return !showAlreadyLoaded
            }).filter(n=>n);
            dispatch(fetchPopularShowsSuccess(newShows));
        }).catch(() => {
            if (selectShowsContentLanguage(getState()) !== language) { return; }
            dispatch(fetchPopularShowsFailure());
        });
    }
);

export const getTrendingShows: DispatchThunk<MovieDb> = (tmdbInstance: MovieDb) => (
    (dispatch, getState) => {
        const language = languageOf(tmdbInstance);
        dispatch(startOverForLanguage(language));
        const loadedPagesCount = selectTrendingShowsLoadedPages(getState());
        if (selectIsTrendingShowsLoading(getState()) || selectIsTrendingShowsFailed(getState())) {
            return;
        }
        dispatch(fetchTrendingShows());

        tmdbInstance.trending({
            // @ts-expect-error This is not a valid type
            page: loadedPagesCount+1, // Provided types does not take this field into account
            media_type: 'tv',
            time_window: 'day',
        }).then((result) => {
            if (selectShowsContentLanguage(getState()) !== language) { return; }
            const loadedTrendingPages = selectTrendingShows(getState());
            const newShows = extractResults(result).filter((newTrendingShow)=> {
                const showAlreadyLoaded = loadedTrendingPages.find((loadedShow) => {
                    return loadedShow.id === newTrendingShow.id
                })
                return !showAlreadyLoaded
            }).filter(n=>n);
            dispatch(fetchTrendingShowsSuccess(newShows));
        }).catch(() => {
            if (selectShowsContentLanguage(getState()) !== language) { return; }
            dispatch(fetchTrendingShowsFailure());
        });
    }
);

export const getShowTypeShows: DispatchThunk<MovieDb> = (tmdbInstance: MovieDb) => (
    (dispatch, getState) => {
        if (selectCurrentShowType(getState()) === SHOW_FILTER_TYPE.SHOW_TYPE_POPULAR) {
            return dispatch(getPopularShows(tmdbInstance));
        }
        dispatch(getTrendingShows(tmdbInstance));
    }
);


/** Ask again for the list on show, after it failed to load (the retry button, or the connection coming back) */
export const retryShows: DispatchThunk<MovieDb> = (tmdbInstance: MovieDb) => (
    (dispatch) => {
        dispatch(clearShowsFailure());
        dispatch(getShowTypeShows(tmdbInstance));
    }
);

export const getCurrentShowInfo: DispatchThunk<{showId:number, tmdbInstance: MovieDb, onError?: () => void}> = ({showId, tmdbInstance, onError}) => (
    (dispatch/*, getState*/) => {
        tmdbInstance.tvInfo({id: showId}).then((tvShow) => {
        // this.setState({tvShow});
            dispatch(setCurrentShow(tvShow));
        }).catch(() => onError?.());
    }
);


export const updateOriginCountriesFilter: DispatchThunk<Set<string>> = (originCountries: Set<string>) => (
    (dispatch/*, getState*/) => {
        return dispatch(setOriginCountriesFilter(Array.from(originCountries)));
    }
);


export const updateOriginalLanguagesFilter: DispatchThunk<Set<string>> = (originalLanguages: Set<string>) => {
    return (dispatch/*, getState*/) => {
        return dispatch(setOriginalLanguagesFilter(Array.from(originalLanguages)));
    };
}

export const updateGenresFilter: DispatchThunk<Set<string>> = (genres: Set<string>) => {
    return (dispatch/*, getState*/) => {
        return dispatch(setGenresFilter(Array.from(genres).map((id) => parseInt(id, 10))));
    };
}