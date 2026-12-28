import useTheMovieDB from "@/hooks/useTheMovieDB";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpDown, CalendarDays, Filter, Languages, Star, Tag, X } from "lucide-react";
import type { TvResult } from "@/modules/moviedb-promise-main/src";
import { genreName } from "@/constants/tvGenreMappings";
import { useI18n } from "@/i18n";
import { languageLabel } from "@/utils/languageLabel";
import { ShowListFilterOption } from "../PopularTvShowsContainer/ShowListFilters";
import ChoiceFilter from "./ChoiceFilter";
import { DEFAULT_MIN_RATING, DEFAULT_SORT, hasCustomChoices, ratingChoices, sortChoices, type SortOrder } from "@/utils/searchChoices";
import { parseSearchFilters, writeSearchFilters } from "@/utils/filterLinks";
import "./styles.scss";
import { SearchedBarItem } from "../SearchContainer";
import { DemoSearchNote } from "../DemoMode";
import { useStickyToolbar } from "@/hooks/useScrollReveal";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { languageOf } from "@/services/tmdbLanguage";
import { LoadFailedNotice } from '../LoadFailedNotice';
import { selectIsDemoMode } from '../AppContainer/selectors';
import { selectSearchListFailed, selectSearchContentLanguage, selectSearchedTVShowsListPageCanLoadMorePages, selectSearchedTVShowsListPageLoadedCount, selectSearchedTVShowsListPageResults, selectSearchListRequestIsLoading } from "../SearchContainer/selectors";
import { queryMoreSearchListResults } from "../SearchContainer/actionCreators";
import { useScrollPositionExec } from '@/hooks/useScrollPosition';
import { Helmet } from 'react-helmet-async';


interface SearchListContainerProps {
    query: string;
}

// While filters hide most results, keep loading more pages (up to this many) so the list doesn't look empty
const FILTER_AUTOLOAD_MIN_RESULTS = 12;
const FILTER_AUTOLOAD_MAX_PAGES = 8;

const decadeOf = (date?: string) => (date && date.length >= 4 ? `${date.slice(0, 3)}0s` : '');

/** The results for one query, with filters over what's loaded so far. Keyed by query, so filters reset for a new search. */
function FilteredResults(props: { query: string; results: TvResult[]; canLoadMore: boolean; isLoading: boolean; loadedPages: number; failed: boolean; onLoadMore: () => void; onRetry: () => void }) {
    // The filters stay reachable while scrolling: tucked away on the way down, back as soon as you scroll up a bit
    const toolbarProps = useStickyToolbar();
    const { t, rich, formatLocale } = useI18n();
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const { query, canLoadMore, isLoading, loadedPages, failed, onLoadMore, onRetry } = props;
    // TMDB's pages can overlap when results shift between requests, which would repeat a show (and its React key)
    const results = useMemo(() => Array.from(new Map(props.results.map((show) => [show.id, show])).values()), [props.results]);
    // The filters live in the address too (?genres=18&decade=2020s&lang=en&rating=7&sort=rating): a link opens the list filtered.
    // They are kept as ids and codes (the same in every language of the site); the chips show their names.
    const [params, setParams] = useSearchParams();
    const [initial] = useState(() => parseSearchFilters(params));
    const [genreIds, setGenreIds] = useState<Set<number>>(() => new Set(initial.genres));
    const [decades, setDecades] = useState<Set<string>>(() => new Set(initial.decades));
    const [languageCodes, setLanguageCodes] = useState<Set<string>>(() => new Set(initial.languages));
    const [minRating, setMinRating] = useState(initial.minRating);
    const [sort, setSort] = useState<SortOrder>(initial.sort);

    // Options come from what's actually in the results, so every choice matches something
    const options = useMemo(() => {
        const genreSet = new Map<string, number>();
        const decadeSet = new Set<string>();
        const languageSet = new Map<string, string>();
        for (const show of results) {
            show.genre_ids?.forEach((id) => { const name = genreName(id, t); if (name) { genreSet.set(name, id); } });
            const decade = decadeOf(show.first_air_date);
            if (decade) { decadeSet.add(decade); }
            if (show.original_language) { languageSet.set(languageLabel(show.original_language, formatLocale), show.original_language); }
        }
        const byName = (a: string, b: string) => a.localeCompare(b, formatLocale);
        return {
            // What the chips list (names), and the id or code each name stands for
            genres: new Set(Array.from(genreSet.keys()).sort(byName)),
            genreIdOf: genreSet,
            decades: new Set(Array.from(decadeSet).sort().reverse()),
            languages: new Set(Array.from(languageSet.keys()).sort(byName)),
            languageCodeOf: languageSet,
        };
    }, [results, t, formatLocale]);
    const genreNames = useMemo(() => new Set(Array.from(genreIds).map((id) => genreName(id, t) ?? String(id))), [genreIds, t]);
    const languageNames = useMemo(() => new Set(Array.from(languageCodes).map((code) => languageLabel(code, formatLocale))), [languageCodes, formatLocale]);

    const filtered = useMemo(() => {
        const list = results.filter((show) => {
            if (genreIds.size && !show.genre_ids?.some((id) => genreIds.has(id))) { return false; }
            if (decades.size && !decades.has(decadeOf(show.first_air_date))) { return false; }
            if (languageCodes.size && !languageCodes.has(show.original_language || '')) { return false; }
            if (minRating && (show.vote_average || 0) < minRating) { return false; }
            return true;
        });
        if (sort === 'rating') { return [...list].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0)); }
        if (sort === 'newest') { return [...list].sort((a, b) => (b.first_air_date || '').localeCompare(a.first_air_date || '')); }
        return list;
    }, [results, genreIds, decades, languageCodes, minRating, sort]);

    // Filters hide shows; the sort order only reorders them. The Clear button resets both
    const hasActiveFilters = genreIds.size > 0 || decades.size > 0 || languageCodes.size > 0 || minRating > DEFAULT_MIN_RATING;
    const isCustomised = hasCustomChoices({ genres: genreIds.size, decades: decades.size, languages: languageCodes.size, minRating, sort });

    // Keep the address in step with the choices (replacing the entry: Back should leave the page, not step through each choice)
    useEffect(() => {
        const next = writeSearchFilters(params, { genres: Array.from(genreIds), decades: Array.from(decades), languages: Array.from(languageCodes), minRating, sort });
        if (next.toString() !== params.toString()) { setParams(next, { replace: true }); }
    }, [params, setParams, genreIds, decades, languageCodes, minRating, sort]);
    const ratingOptions = useMemo(() => ratingChoices(t), [t]);
    const sortOptions = useMemo(() => sortChoices(t), [t]);

    // Few results survive the filters: pull in more pages (bounded), rather than leaving a short list that can't be scrolled
    useEffect(() => {
        if (hasActiveFilters && filtered.length < FILTER_AUTOLOAD_MIN_RESULTS && canLoadMore && !isLoading && loadedPages > 0 && loadedPages < FILTER_AUTOLOAD_MAX_PAGES) {
            onLoadMore();
        }
    }, [hasActiveFilters, filtered.length, canLoadMore, isLoading, loadedPages, onLoadMore]);

    function clearAll() {
        setGenreIds(new Set());
        setDecades(new Set());
        setLanguageCodes(new Set());
        setMinRating(DEFAULT_MIN_RATING);
        setSort(DEFAULT_SORT);
    }

    // The search could not be done (offline, TMDB down): that is not "no results"
    if (failed && !results.length) {
        return (
            <div className="search-results-page">
                <h1 className="text-4xl text-center my-4">{rich('searchResults.titleFailed', { query }, { em: (text) => <em>{text}</em> })}</h1>
                {/* In demo mode the demo notice already explains (and loads the page again when the connection returns) */}
                {!isDemoMode && <LoadFailedNotice variant="search" onRetry={onRetry} />}
            </div>
        );
    }

    return (
        <div className="search-results-page">
            <h1 className="text-4xl text-center my-4">{rich(results.length ? 'searchResults.title' : 'searchResults.titleNone', { query }, { em: (text) => <em>{text}</em> })}</h1>
            <DemoSearchNote />

            {results.length > 1 && (
                <div className="sticky-toolbar search-filters-bar" {...toolbarProps}>
                <div className="search-filters" role="group" aria-label={t('searchResults.filterLabel')}>
                    <span className="show-filters-label"><Filter aria-hidden="true" />{t('searchResults.filter')}</span>
                    <ShowListFilterOption title={t('filters.genres')} icon={Tag} listSet={options.genres} activeItems={genreNames} onApply={(names) => setGenreIds(new Set(Array.from(names).flatMap((name) => options.genreIdOf.get(name) ?? [])))} />
                    <ShowListFilterOption title={t('searchResults.decade')} icon={CalendarDays} listSet={options.decades} activeItems={decades} onApply={setDecades} />
                    <ShowListFilterOption title={t('filters.language')} icon={Languages} listSet={options.languages} activeItems={languageNames} onApply={(names) => setLanguageCodes(new Set(Array.from(names).flatMap((name) => options.languageCodeOf.get(name) ?? [])))} />
                    <ChoiceFilter title={t('searchResults.rating')} icon={Star} options={ratingOptions} value={String(minRating)} defaultValue={String(DEFAULT_MIN_RATING)} onChange={(value) => setMinRating(Number(value))} />
                    <ChoiceFilter title={t('searchResults.sort')} icon={ArrowUpDown} options={sortOptions} value={sort} defaultValue={DEFAULT_SORT} onChange={(value) => setSort(value as SortOrder)} />
                    {isCustomised && <button type="button" className="search-filters-clear" onClick={clearAll}><X aria-hidden="true" /><span className="search-filters-clear-text">{t('common.clear')}</span></button>}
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
    const failed = useAppSelector(selectSearchListFailed);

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

    const retry = useCallback(() => {
        if (!movieDbApi) { return; }
        dispatch(queryMoreSearchListResults({ tmdbInstance: movieDbApi, searchQuery, retry: true }));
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
                failed={failed}
                onLoadMore={loadMore}
                onRetry={retry}
            />
        </>
    );
}

export default SearchListContainer;
