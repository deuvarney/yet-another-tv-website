import useTheMovieDB from "@/hooks/useTheMovieDB";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowUpDown, CalendarDays, Filter, Languages, Star, Tag, X } from "lucide-react";
import type { TvResult } from "@/modules/moviedb-promise-main/src";
import { genreName } from "@/constants/tvGenreMappings";
import { useI18n } from "@/i18n";
import { languageLabel } from "@/utils/languageLabel";
import { ShowListFilterOption } from "../PopularTvShowsContainer/ShowListFilters";
import "./styles.scss";
import { SearchedBarItem } from "../SearchContainer";
import { DemoSearchNote } from "../DemoMode";
import { useStickyToolbar } from "@/hooks/useScrollReveal";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { languageOf } from "@/services/tmdbLanguage";
import { selectSearchContentLanguage, selectSearchedTVShowsListPageCanLoadMorePages, selectSearchedTVShowsListPageLoadedCount, selectSearchedTVShowsListPageResults, selectSearchListRequestIsLoading } from "../SearchContainer/selectors";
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

const decadeOf = (date?: string) => (date && date.length >= 4 ? `${date.slice(0, 3)}0s` : '');

/** The results for one query, with filters over what's loaded so far. Keyed by query, so filters reset for a new search. */
function FilteredResults(props: { query: string; results: TvResult[]; canLoadMore: boolean; isLoading: boolean; loadedPages: number; onLoadMore: () => void }) {
    // The filters stay reachable while scrolling: tucked away on the way down, back as soon as you scroll up a bit
    const toolbarProps = useStickyToolbar();
    const { t, rich, formatLocale } = useI18n();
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
            show.genre_ids?.forEach((id) => { const name = genreName(id, t); if (name) { genreSet.add(name); } });
            const decade = decadeOf(show.first_air_date);
            if (decade) { decadeSet.add(decade); }
            if (show.original_language) { languageSet.add(languageLabel(show.original_language, formatLocale)); }
        }
        return {
            genres: new Set(Array.from(genreSet).sort((a, b) => a.localeCompare(b, formatLocale))),
            decades: new Set(Array.from(decadeSet).sort().reverse()),
            languages: new Set(Array.from(languageSet).sort((a, b) => a.localeCompare(b, formatLocale))),
        };
    }, [results, t, formatLocale]);

    const filtered = useMemo(() => {
        const list = results.filter((show) => {
            if (genres.size && !show.genre_ids?.some((id) => genres.has(genreName(id, t) ?? ''))) { return false; }
            if (decades.size && !decades.has(decadeOf(show.first_air_date))) { return false; }
            if (languages.size && !languages.has(languageLabel(show.original_language || '', formatLocale))) { return false; }
            if (minRating && (show.vote_average || 0) < minRating) { return false; }
            return true;
        });
        if (sort === 'rating') { return [...list].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0)); }
        if (sort === 'newest') { return [...list].sort((a, b) => (b.first_air_date || '').localeCompare(a.first_air_date || '')); }
        return list;
    }, [results, genres, decades, languages, minRating, sort, t, formatLocale]);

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
            <h1 className="text-4xl text-center my-4">{rich(results.length ? 'searchResults.title' : 'searchResults.titleNone', { query }, { em: (text) => <em>{text}</em> })}</h1>
            <DemoSearchNote />

            {results.length > 1 && (
                <div className="sticky-toolbar search-filters-bar" {...toolbarProps}>
                <div className="search-filters" role="group" aria-label={t('searchResults.filterLabel')}>
                    <span className="show-filters-label"><Filter aria-hidden="true" />{t('searchResults.filter')}</span>
                    <ShowListFilterOption title={t('filters.genres')} icon={Tag} listSet={options.genres} activeItems={genres} onApply={setGenres} />
                    <ShowListFilterOption title={t('searchResults.decade')} icon={CalendarDays} listSet={options.decades} activeItems={decades} onApply={setDecades} />
                    <ShowListFilterOption title={t('filters.language')} icon={Languages} listSet={options.languages} activeItems={languages} onApply={setLanguages} />
                    <label className="search-select">
                        <Star className="search-select-icon" aria-hidden="true" /><span className="search-select-text">{t('searchResults.rating')}</span>
                        <select value={minRating} onChange={(evt) => setMinRating(Number(evt.target.value))}>
                            {MIN_RATINGS.map((rating) => <option key={rating} value={rating}>{rating ? t('searchResults.ratingMin', { rating }) : t('searchResults.any')}</option>)}
                        </select>
                    </label>
                    <label className="search-select">
                        <ArrowUpDown className="search-select-icon" aria-hidden="true" /><span className="search-select-text">{t('searchResults.sort')}</span>
                        <select value={sort} onChange={(evt) => setSort(evt.target.value as SortOrder)}>
                            <option value="relevance">{t('searchResults.sortRelevance')}</option>
                            <option value="rating">{t('searchResults.sortRating')}</option>
                            <option value="newest">{t('searchResults.sortNewest')}</option>
                        </select>
                    </label>
                    {hasActiveFilters && <button type="button" className="search-filters-clear" onClick={clearAll}><X aria-hidden="true" />{t('common.clear')}</button>}
                    <span className="search-filters-count" aria-live="polite">{hasActiveFilters ? t('searchResults.shownOf', { count: filtered.length, total: results.length }) : t('searchResults.shown', { count: results.length })}</span>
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
                    {isLoading || canLoadMore ? t('searchResults.lookingForMatches') : t('searchResults.noMatches')}
                    {!isLoading && <button type="button" onClick={clearAll}>{t('searchResults.clearFilters')}</button>}
                </p>
            )}
            {hasActiveFilters && canLoadMore && !isLoading && filtered.length > 0 && (
                <div className="search-load-more"><button type="button" onClick={onLoadMore}>{t('searchResults.loadMore')}</button></div>
            )}
        </div>
    );
}

function SearchListContainer(props: SearchListContainerProps) {

    const [movieDbApi] = useTheMovieDB();
    const { t } = useI18n();

    const dispatch = useAppDispatch();
    const searchBarSearchTvResults = useAppSelector(selectSearchedTVShowsListPageResults);
    const loadedSearchResultsPagesCount = useAppSelector(selectSearchedTVShowsListPageLoadedCount);
    const canLoadMore = useAppSelector(selectSearchedTVShowsListPageCanLoadMorePages);
    const isLoading = useAppSelector(selectSearchListRequestIsLoading);
    const searchQuery = props.query.trim();
    const resultsLanguage = useAppSelector(selectSearchContentLanguage);

    useEffect(() => {
        // Deep link / reload: nothing has been loaded yet, so fetch the first page once the client is ready.
        // Also when the site's language changed: the results held are in the old one and are loaded again.
        if (movieDbApi && searchQuery && (!loadedSearchResultsPagesCount || resultsLanguage !== languageOf(movieDbApi))) {
            dispatch(queryMoreSearchListResults({ tmdbInstance: movieDbApi, searchQuery }));
        }
    }, [dispatch, loadedSearchResultsPagesCount, movieDbApi, searchQuery, resultsLanguage]);

    const loadMore = useCallback(() => {
        if (!movieDbApi) { return; }
        dispatch(queryMoreSearchListResults({ tmdbInstance: movieDbApi, searchQuery }));
    }, [dispatch, movieDbApi, searchQuery]);

    useScrollPositionExec(.75, loadMore);

    return (
        <>
            <Helmet>
                <title>{t('searchResults.pageTitle', { query: searchQuery })}</title>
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
