import type { DispatchThunk } from '@/hooks/redux';
import { MovieDb } from '@/services/theMovieDbApi';
import { languageOf } from '@/services/tmdbLanguage';
import { selectAvailablePages, selectLoadedPagesCount, selectSearchedTvShows, selectSearchedTVShowsListPageCanLoadMorePages, selectSearchContentLanguage, selectSearchedTVShowsListPageLoadedCount, selectSearchListFailed, selectSearchListRequestIsLoading, selectSearchQuery, selectSearchTvShowListSearchQuery } from './selectors';
import { resetSearchForLanguage, clearSearchedShows, fetchSearchShowsFailure, fetchSearchShowsListFailure, fetchSearchShowsListRequest, fetchSearchShowsListSuccess, fetchSearchShowsRequest, fetchSearchShowsSuccess, setSearchedTvShowsListResults, setSearchQuery } from './reducer';



/** Results held in the store are in one language: when the client asks for another, they are dropped */
const startOverForLanguage: DispatchThunk<string> = (language) => (dispatch, getState) => {
    if (selectSearchContentLanguage(getState()) !== language) {
        dispatch(resetSearchForLanguage(language));
    }
};

export const updateSearchQuery: DispatchThunk<{ tmdbInstance: MovieDb, searchQuery: string }> = ({ tmdbInstance, searchQuery }) => (
    (dispatch, getState) => {
        const language = languageOf(tmdbInstance);
        // The same words in another language are a new search
        const languageChanged = selectSearchContentLanguage(getState()) !== language;
        dispatch(startOverForLanguage(language));
        const currentSearchQuery = selectSearchQuery(getState());
        if (searchQuery !== currentSearchQuery || languageChanged) {

            dispatch(setSearchQuery(searchQuery));

            const updatedSearchQuery = searchQuery.trim();
            if (!updatedSearchQuery) { return; }

            dispatch(fetchSearchShowsRequest({searchQuery: updatedSearchQuery}));
            tmdbInstance?.searchTv({ query: updatedSearchQuery })
                .then((res) => {
                    // A slower response for an older query must not overwrite the results of the current one
                    if (selectSearchQuery(getState()).trim() !== updatedSearchQuery) { return; }
                    if (selectSearchContentLanguage(getState()) !== language) { return; }
                    if (res?.results) {
                        dispatch(fetchSearchShowsSuccess({
                            results: res.results,
                            totalPages: res.total_pages || 1
                        }));
                    }
                }).catch(() => {
                    // The dropdown says the search could not be done (it is not "no results")
                    if (selectSearchQuery(getState()).trim() !== updatedSearchQuery) { return; }
                    dispatch(fetchSearchShowsFailure())
                });
        }
    }
);

export const queryMoreSearchListResults: DispatchThunk<{ tmdbInstance: MovieDb, searchQuery: string, retry?: boolean }> = ({ tmdbInstance, searchQuery, retry = false }) => (
    (dispatch, getState) => {
        const language = languageOf(tmdbInstance);
        dispatch(startOverForLanguage(language));
        const loadedSearchResultsPagesCount = selectSearchedTVShowsListPageLoadedCount(getState());
        // TODO: Update this logic to check if available page count against the current loaded count
        if (
            selectSearchListRequestIsLoading(getState()) ||
            // After a failure it is asked again only on purpose (the retry button, the connection coming back), not by scrolling
            (!retry && selectSearchListFailed(getState())) ||
            !selectSearchedTVShowsListPageCanLoadMorePages(getState())
        ) {
            return;
        }

        dispatch(fetchSearchShowsListRequest());
        tmdbInstance.searchTv({
            query: searchQuery,
            page: loadedSearchResultsPagesCount + 1
        })
        .then((res) => {
            if (selectSearchContentLanguage(getState()) !== language) { return; }
            dispatch(fetchSearchShowsListSuccess({
                results: res?.results || [],
                totalPages: res.total_pages || 1
            }));
        }).catch(() => {
            if (selectSearchContentLanguage(getState()) !== language) { return; }
            dispatch(fetchSearchShowsListFailure())
        });

    }
)

export const clearSearchResults: DispatchThunk = () => (
    (dispatch) => {
        dispatch(clearSearchedShows());
    }
);

/** Forget the search typed in the header (going home): its text and its dropdown results. An answer still on its way is ignored, as its query no longer matches. */
export const clearSearchQuery: DispatchThunk = () => (
    (dispatch) => {
        dispatch(setSearchQuery(''));
        dispatch(clearSearchedShows());
    }
);

export const copySearchResultsToSearchListPageResults: DispatchThunk = () => (
    (dispatch, getState) => {
        const searchQuery = selectSearchQuery(getState());
        const searchTvShowListSearchQuery = selectSearchTvShowListSearchQuery(getState());
        if (searchQuery && searchQuery !== searchTvShowListSearchQuery) {
            const searchResults = selectSearchedTvShows(getState());
            const availablePages = selectAvailablePages(getState());
            const loadedPagesCount = selectLoadedPagesCount(getState());
            dispatch(setSearchedTvShowsListResults({ results: searchResults, totalPages: availablePages, loadedPagesCount, searchQuery }));
        }
    }
)

/** Empty the results page for a new query, so that page loads the first page for it itself */
export const resetSearchListResults: DispatchThunk<{ searchQuery: string }> = ({ searchQuery }) => (
    (dispatch) => {
        dispatch(setSearchedTvShowsListResults({ results: [], totalPages: 0, loadedPagesCount: 0, searchQuery }));
    }
);
