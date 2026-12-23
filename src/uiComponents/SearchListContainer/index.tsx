import useTheMovieDB from "@/hooks/useTheMovieDB";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Filter, X } from "lucide-react";
import type { TvResult } from "@/modules/moviedb-promise-main/src";
import { genreIdMapping } from "@/constants/tvGenreMappings";
import { ShowListFilterOption } from "../PopularTvShowsContainer/ShowListFilters";
import "./styles.scss";
import { SearchedBarItem } from "../SearchContainer";
import { DemoSearchNote } from "../DemoMode";
import { useStickyToolbar } from "@/hooks/useScrollReveal";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { selectSearchedTVShowsListPageCanLoadMorePages, selectSearchedTVShowsListPageLoadedCount, selectSearchedTVShowsListPageResults, selectSearchListRequestIsLoading } from "../SearchContainer/selectors";
import { queryMoreSearchListResults } from "../SearchContainer/actionCreators";
import { useScrollPositionExec } from '@/hooks/useScrollPosition';
import { Helmet } from 'react-helmet-async';


interface SearchListContainerProps {
    query: string;
}

type SortOrder = 'relevance' | 'rating' | 'newest';
const MIN_RATINGS = [0, 6, 7, 8];
// While filters hide most results, keep loading more pages (up to this many) so the list doesn't look empty
const FILTER_AUTOLOAD_MIN_RESULTS = 12;
const FILTER_AUTOLOAD_MAX_PAGES = 8;

const languageNames = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(undefined, { type: 'language' }) : undefined;
function languageLabel(code: string) {
    try { return languageNames?.of(code) || code; } catch { return code; }
}

const decadeOf = (date?: string) => (date && date.length >= 4 ? `${date.slice(0, 3)}0s` : '');

/** The results for one query, with filters over what's loaded so far. Keyed by query, so filters reset for a new search. */
function FilteredResults(props: { query: string; results: TvResult[]; canLoadMore: boolean; isLoading: boolean; loadedPages: number; onLoadMore: () => void }) {
    // The filters stay reachable while scrolling: tucked away on the way down, back as soon as you scroll up a bit
    const toolbarProps = useStickyToolbar();
    const { query, canLoadMore, isLoading, loadedPages, onLoadMore } = props;
    // TMDB's pages can overlap when results shift between requests, which would repeat a show (and its React key)
    const results = useMemo(() => Array.from(new Map(props.results.map((show) => [show.id, show])).values()), [props.results]);
    const [genres, setGenres] = useState<Set<string>>(new Set());
    const [decades, setDecades] = useState<Set<string>>(new Set());
    const [languages, setLanguages] = useState<Set<string>>(new Set());
    const [minRating, setMinRating] = useState(0);
    const [sort, setSort] = useState<SortOrder>('relevance');

    // Options come from what's actually in the results, so every choice matches something
    const options = useMemo(() => {
        const genreSet = new Set<string>();
        const decadeSet = new Set<string>();
        const languageSet = new Set<string>();
        for (const show of results) {
            show.genre_ids?.forEach((id) => { if (genreIdMapping[id.toString()]) { genreSet.add(genreIdMapping[id.toString()]); } });
            const decade = decadeOf(show.first_air_date);
            if (decade) { decadeSet.add(decade); }
            if (show.original_language) { languageSet.add(languageLabel(show.original_language)); }
        }
        return {
            genres: new Set(Array.from(genreSet).sort()),
            decades: new Set(Array.from(decadeSet).sort().reverse()),
            languages: new Set(Array.from(languageSet).sort()),
        };
    }, [results]);

    const filtered = useMemo(() => {
        const list = results.filter((show) => {
            if (genres.size && !show.genre_ids?.some((id) => genres.has(genreIdMapping[id.toString()]))) { return false; }
            if (decades.size && !decades.has(decadeOf(show.first_air_date))) { return false; }
            if (languages.size && !languages.has(languageLabel(show.original_language || ''))) { return false; }
            if (minRating && (show.vote_average || 0) < minRating) { return false; }
            return true;
        });
        if (sort === 'rating') { return [...list].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0)); }
        if (sort === 'newest') { return [...list].sort((a, b) => (b.first_air_date || '').localeCompare(a.first_air_date || '')); }
        return list;
    }, [results, genres, decades, languages, minRating, sort]);

    const hasActiveFilters = genres.size > 0 || decades.size > 0 || languages.size > 0 || minRating > 0;

    // Few results survive the filters: pull in more pages (bounded), rather than leaving a short list that can't be scrolled
    useEffect(() => {
        if (hasActiveFilters && filtered.length < FILTER_AUTOLOAD_MIN_RESULTS && canLoadMore && !isLoading && loadedPages > 0 && loadedPages < FILTER_AUTOLOAD_MAX_PAGES) {
            onLoadMore();
        }
    }, [hasActiveFilters, filtered.length, canLoadMore, isLoading, loadedPages, onLoadMore]);

    function clearAll() {
        setGenres(new Set());
        setDecades(new Set());
        setLanguages(new Set());
        setMinRating(0);
    }

    return (
        <div className="search-results-page">
            <h1 className="text-4xl text-center my-4">{!results.length ? 'No ' : ''}Search Results for: <em>&quot;{query}&quot;</em></h1>
            <DemoSearchNote />

            {results.length > 1 && (
                <div className="sticky-toolbar search-filters-bar" {...toolbarProps}>
                <div className="search-filters" role="group" aria-label="Filter results">
                    <span className="show-filters-label"><Filter aria-hidden="true" />Filter</span>
                    <ShowListFilterOption title="Genres" listSet={options.genres} activeItems={genres} onApply={setGenres} />
                    <ShowListFilterOption title="Decade" listSet={options.decades} activeItems={decades} onApply={setDecades} />
                    <ShowListFilterOption title="Language" listSet={options.languages} activeItems={languages} onApply={setLanguages} />
                    <label className="search-select">
                        <span>Rating</span>
                        <select value={minRating} onChange={(evt) => setMinRating(Number(evt.target.value))}>
                            {MIN_RATINGS.map((rating) => <option key={rating} value={rating}>{rating ? `${rating}+` : 'Any'}</option>)}
                        </select>
                    </label>
                    <label className="search-select">
                        <span>Sort</span>
                        <select value={sort} onChange={(evt) => setSort(evt.target.value as SortOrder)}>
                            <option value="relevance">Best match</option>
                            <option value="rating">Highest rated</option>
                            <option value="newest">Newest</option>
                        </select>
                    </label>
                    {hasActiveFilters && <button type="button" className="search-filters-clear" onClick={clearAll}><X aria-hidden="true" />Clear</button>}
                    <span className="search-filters-count" aria-live="polite">{hasActiveFilters ? `${filtered.length} of ${results.length} shown` : `${results.length} shown`}</span>
                </div>
                </div>
            )}

            <ul className="mx-auto max-w-[1100px] px-[12px] pb-[24px]">
                {filtered.map((tvShow, idx) => {
                    return (
                        <li key={tvShow.id} className="searched-tv-show-list-item mb-3 p-3" style={{ '--i': idx % 12 } as CSSProperties}>
                            {/* TODO: Temp import */}
                            <SearchedBarItem tvShow={tvShow} onShowClicked={() => { }} maxGenreIds={4} />
                        </li>
                    );
                })}
            </ul>

            {hasActiveFilters && !filtered.length && (
                <p className="search-no-matches">
                    {isLoading || canLoadMore ? 'Looking for matches in more results...' : 'No results match these filters.'}
                    {!isLoading && <button type="button" onClick={clearAll}>Clear filters</button>}
                </p>
            )}
            {hasActiveFilters && canLoadMore && !isLoading && filtered.length > 0 && (
                <div className="search-load-more"><button type="button" onClick={onLoadMore}>Load more results</button></div>
            )}
        </div>
    );
}

function SearchListContainer(props: SearchListContainerProps) {

    const [movieDbApi] = useTheMovieDB();

    const dispatch = useAppDispatch();
    const searchBarSearchTvResults = useAppSelector(selectSearchedTVShowsListPageResults);
    const loadedSearchResultsPagesCount = useAppSelector(selectSearchedTVShowsListPageLoadedCount);
    const canLoadMore = useAppSelector(selectSearchedTVShowsListPageCanLoadMorePages);
    const isLoading = useAppSelector(selectSearchListRequestIsLoading);
    const searchQuery = props.query.trim();

    useEffect(() => {
        // Deep link / reload: nothing has been loaded yet, so fetch the first page once the client is ready
        if (!loadedSearchResultsPagesCount && searchQuery && movieDbApi) {
            dispatch(queryMoreSearchListResults({ tmdbInstance: movieDbApi, searchQuery }));
        }
    }, [dispatch, loadedSearchResultsPagesCount, movieDbApi, searchQuery]);

    const loadMore = useCallback(() => {
        if (!movieDbApi) { return; }
        dispatch(queryMoreSearchListResults({ tmdbInstance: movieDbApi, searchQuery }));
    }, [dispatch, movieDbApi, searchQuery]);

    useScrollPositionExec(.75, loadMore);

    return (
        <>
            <Helmet>
                <title>{searchQuery} - YATW Search</title>
            </Helmet>
            <FilteredResults
                key={searchQuery}
                query={props.query}
                results={searchBarSearchTvResults}
                canLoadMore={canLoadMore}
                isLoading={isLoading}
                loadedPages={loadedSearchResultsPagesCount}
                onLoadMore={loadMore}
            />
        </>
    );
}

export default SearchListContainer;
