import type { DispatchThunk } from '@/hooks/redux';
import { MovieDb } from '@/services/theMovieDbApi';
import { selectAvailablePages, selectLoadedPagesCount, selectSearchedTvShows, selectSearchedTVShowsListPageCanLoadMorePages, selectSearchedTVShowsListPageLoadedCount, selectSearchListRequestIsLoading, selectSearchQuery, selectSearchTvShowListSearchQuery } from './selectors';
import { clearSearchedShows, fetchSearchShowsFailure, fetchSearchShowsListFailure, fetchSearchShowsListRequest, fetchSearchShowsListSuccess, fetchSearchShowsRequest, fetchSearchShowsSuccess, setSearchedTvShowsListResults, setSearchQuery } from './reducer';



export const updateSearchQuery: DispatchThunk<{ tmdbInstance: MovieDb, searchQuery: string }> = ({ tmdbInstance, searchQuery }) => (
    (dispatch, getState) => {
        const currentSearchQuery = selectSearchQuery(getState());
        if (searchQuery !== currentSearchQuery) {

            dispatch(setSearchQuery(searchQuery));

            const updatedSearchQuery = searchQuery.trim();
            if (!updatedSearchQuery) { return; }

            dispatch(fetchSearchShowsRequest({searchQuery: updatedSearchQuery}));
            tmdbInstance?.searchTv({ query: updatedSearchQuery })
                .then((res) => {
                    // A slower response for an older query must not overwrite the results of the current one
                    if (selectSearchQuery(getState()).trim() !== updatedSearchQuery) { return; }
                    if (res?.results) {
                        dispatch(fetchSearchShowsSuccess({
                            results: res.results,
                            totalPages: res.total_pages || 1
                        }));
                    }
                }).catch(err => {
                    console.error(err);
                    dispatch(fetchSearchShowsFailure())
                });
        }
    }
);

export const queryMoreSearchListResults: DispatchThunk<{ tmdbInstance: MovieDb, searchQuery: string }> = ({ tmdbInstance, searchQuery }) => (
    (dispatch, getState) => {
        const loadedSearchResultsPagesCount = selectSearchedTVShowsListPageLoadedCount(getState());
        // TODO: Update this logic to check if available page count against the current loaded count
        if (
            selectSearchListRequestIsLoading(getState()) ||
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
            dispatch(fetchSearchShowsListSuccess({
                results: res?.results || [],
                totalPages: res.total_pages || 1
            }));
        }).catch(err => {
            console.error(err);
            dispatch(fetchSearchShowsListFailure())
        });

    }
)

export const clearSearchResults: DispatchThunk = () => (
    (dispatch) => {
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
