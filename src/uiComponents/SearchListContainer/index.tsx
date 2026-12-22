import useTheMovieDB from "@/hooks/useTheMovieDB";
import { useEffect, type CSSProperties } from "react";
import { SearchedBarItem } from "../SearchContainer";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { selectSearchedTVShowsListPageLoadedCount, selectSearchedTVShowsListPageResults } from "../SearchContainer/selectors";
import { queryMoreSearchListResults } from "../SearchContainer/actionCreators";
import { useScrollPositionExec } from '@/hooks/useScrollPosition';
import { Helmet } from 'react-helmet-async';


interface SearchListContainerProps {
    query: string;
}

function SearchListContainer(props: SearchListContainerProps) {

    const [movieDbApi] = useTheMovieDB();

    const dispatch = useAppDispatch();
    const searchBarSearchTvResults = useAppSelector(selectSearchedTVShowsListPageResults);
    const loadedSearchResultsPagesCount = useAppSelector(selectSearchedTVShowsListPageLoadedCount);
    const searchQuery = props.query.trim();

    useEffect(() => {
        // Deep link / reload: nothing has been loaded yet, so fetch the first page once the client is ready
        if (!loadedSearchResultsPagesCount && searchQuery && movieDbApi) {
            dispatch(queryMoreSearchListResults({ tmdbInstance: movieDbApi, searchQuery }));
        }
    }, [dispatch, loadedSearchResultsPagesCount, movieDbApi, searchQuery]);

    useScrollPositionExec(.75, () => {
        if (!movieDbApi) { return; }
        dispatch(queryMoreSearchListResults({ tmdbInstance: movieDbApi, searchQuery }));
    });

    return (
        <>
            <Helmet>
                <title>{searchQuery} - YATW Search</title>
            </Helmet>
            {/* <ShowListFilters /> */}
            <h1 className="text-4xl text-center my-4">{!searchBarSearchTvResults.length ? 'No ' : ''}Search Results for: <em>&quot;{props.query}&quot;</em></h1>
            <ul className="mx-auto max-w-[1100px] px-[12px] pb-[24px]">
                {searchBarSearchTvResults.map((tvShow, idx) => {
                    return (
                        <li key={tvShow.id} className="searched-tv-show-list-item mb-3 p-3" style={{ '--i': idx % 12 } as CSSProperties}>
                            {/* TODO: Temp import */}
                            <SearchedBarItem tvShow={tvShow} onShowClicked={() => { }} maxGenreIds={4} />
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

export default SearchListContainer;