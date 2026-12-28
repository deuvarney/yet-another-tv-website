

import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

import { useDynamicScrollExec } from '@/hooks/useScrollPosition';
import { DemoEndNotice } from '../DemoMode';
import { LoadFailedNotice } from '../LoadFailedNotice';
import { useStickyToolbar } from '@/hooks/useScrollReveal';
import MovieItem from '../MovieItem';
import BackdropMosaic from '../base/BackdropMosaic';
import { ShowPeek } from './ShowPeek';
import { useShowPeek } from './ShowPeek/useShowPeek';
import { useGridColumns } from '@/hooks/useGridColumns';
import { revealedUpTo, useFirstNearCard } from '@/hooks/useFirstNearCard';

// import action Creators
import { updateSelectedShowType, getShowTypeShows, retryShows, updateGenresFilter, updateOriginalLanguagesFilter, updateOriginCountriesFilter } from './actionCreators';

// import selectors
import { selectCurrentListFailed, selectCurrentShowType, selectFilteredShows, selectSetGenresFilter, selectSetOriginalLanguagesFilter, selectSetOriginCountriesFilter } from './selectors';
import { hasHomeFilterParams, parseHomeFilters, writeHomeFilters } from '@/utils/filterLinks';

import './styles.scss';
import { SHOW_FILTER_TYPE, type Show } from '@/types/themoviedbTypes';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import ShowListFilters from './ShowListFilters';
import ShowTypeSwitch from './ShowTypeSwitch';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import { selectIsHomeFiltersEnabled } from '../AppContainer/selectors';
import { useI18n } from '@/i18n';

type ShowsGridViewProps = {
    isPopularSelected: boolean;
    isTrendingSelected: boolean;
    onPopularClicked: () => void;
    onTrendingClicked: () => void;
    shows: Show[];
    showHomeFilters: boolean;
}

// Posters in the same row/column cascade by this much when revealed together
const REVEAL_STAGGER_MS = 55;
const REVEAL_COLUMNS = 6;

interface ShowCardProps {
    show: Show;
    index: number;
    isRevealed: boolean;
    onSettled: (id: number) => void;
    /** Ref for the card's element, so the list knows which cards are near the window */
    observe: (element: HTMLElement | null) => void | (() => void);
}

/**
 * One poster in the list. Memoised: every poster that settles (and every 4 s timeout) re-renders the list, and on a long list that was
 * hundreds of cards each time. With the same props a card now skips it, so only the few at the edge of the reveal re-render.
 */
const ShowCard = memo(function ShowCard({ show, index, isRevealed, onSettled, observe }: ShowCardProps) {
    return (
        <Link ref={observe} className='movie-item-link' to={`/show/${show.id}`} data-show-id={show.id} style={{ '--i': index % 20 } as CSSProperties}>
            <MovieItem {...show} isRevealed={isRevealed} revealDelayMs={(index % REVEAL_COLUMNS) * REVEAL_STAGGER_MS} onSettled={onSettled} />
        </Link>
    );
});

function ShowsGridView(props: ShowsGridViewProps) {
    // Posters arrive in whatever order the network delivers them. Reveal cards in grid order instead: a card is shown only once it
    // and every card before it are ready, so a poster further down never appears before the ones above it. The order starts at the
    // first card near the window, not at the top of the list: cards far above it are never requested, so on a long list (scroll far,
    // open a show, go back) waiting for them held the whole window back for the 4 s timeout. They are revealed on their own, as they settle.
    const [settledIds, setSettledIds] = useState<ReadonlySet<number>>(() => new Set());
    const markSettled = useCallback((id: number) => {
        setSettledIds((previous) => previous.has(id) ? previous : new Set(previous).add(id));
    }, []);
    const ids = useMemo(() => props.shows.map((show) => show.id), [props.shows]);
    const { firstNear, observe } = useFirstNearCard(ids);
    const revealedCount = revealedUpTo(ids, settledIds, firstNear);

    // The Popular/Trending switch and filters stay reachable while scrolling: hidden on the way down, back as soon as you scroll up a bit.
    // On a phone the header's search row tucks away with them
    const toolbarProps = useStickyToolbar({ tuckHeader: true });

    const [grid, setGrid] = useState<HTMLDivElement | null>(null);
    const columns = useGridColumns(grid);
    const { peek, close, gridProps } = useShowPeek(props.shows, columns);
    const backdropPaths = useMemo(() => props.shows.map((show) => show.backdrop_path), [props.shows]);

    return (
        <div className="tv-series">
          {/* Decorative: the shows' own backdrops, fading in tiles behind the list */}
          <BackdropMosaic backdropPaths={backdropPaths} />
          <div className="sticky-toolbar tv-series-toolbar" {...toolbarProps}>
            <div className="tv-series-filters">
                <ShowTypeSwitch
                    isPopularSelected={props.isPopularSelected}
                    isTrendingSelected={props.isTrendingSelected}
                    onPopularClicked={props.onPopularClicked}
                    onTrendingClicked={props.onTrendingClicked}
                />
                {/* Same row as the switch: right-aligned on wide screens, beside it (as icons when short of room) on narrow ones */}
                {!!props.showHomeFilters && <ShowListFilters />}
            </div>
          </div>


            <div className="popular-tv-shows" ref={setGrid} {...gridProps}>
                {
                    props.shows.map((currentTvShow, idx) => (
                        <ShowCard key={currentTvShow.id} show={currentTvShow} index={idx} isRevealed={idx < firstNear ? settledIds.has(currentTvShow.id) : idx < revealedCount} onSettled={markSettled} observe={observe} />
                    ))
                }
                {!!peek && <ShowPeek key={peek.show.id} peek={peek} onClose={close} />}
            </div>
        </div>
    );
}


/**
 * The home filters live in the address (/?genres=18&lang=ko&country=KR): an address with filters sets them when the page opens, and
 * changing them rewrites the address (replacing the entry, so Back does not step through every choice). Nothing happens while the
 * filters are switched off in Settings, since they could not be seen or cleared.
 */
function useHomeFilterLinks(enabled: boolean) {
    const [params, setParams] = useSearchParams();
    const dispatch = useAppDispatch();
    const countries = useAppSelector(selectSetOriginCountriesFilter);
    const languages = useAppSelector(selectSetOriginalLanguagesFilter);
    const genres = useAppSelector(selectSetGenresFilter);
    // The address is read when the page opens, and the pass that follows (which still sees the old state) must not write it back
    const skipNextWrite = useRef(false);

    useEffect(() => {
        if (enabled && hasHomeFilterParams(params)) {
            const filters = parseHomeFilters(params);
            dispatch(updateOriginCountriesFilter(new Set(filters.countries)));
            dispatch(updateOriginalLanguagesFilter(new Set(filters.languages)));
            dispatch(updateGenresFilter(new Set(filters.genres.map(String))));
            skipNextWrite.current = true;
        }
        // Once, when the page opens
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!enabled) { return; }
        if (skipNextWrite.current) { skipNextWrite.current = false; return; }
        const next = writeHomeFilters(params, { genres: Array.from(genres), languages: Array.from(languages), countries: Array.from(countries) });
        if (next.toString() !== params.toString()) { setParams(next, { replace: true }); }
    }, [enabled, params, setParams, genres, languages, countries]);
}

function PopularTvShowsContainer(/*props*/) {
    const popularTvShows = useAppSelector(selectFilteredShows);
    const showType = useAppSelector(selectCurrentShowType);
    const showHomeFilters = useAppSelector(selectIsHomeFiltersEnabled);
    const listFailed = useAppSelector(selectCurrentListFailed);
    useHomeFilterLinks(showHomeFilters);
    const [theMovieDB] = useTheMovieDB();
    const dispatch = useAppDispatch();
    const { t } = useI18n();

    useEffect(() => {
        // this.props.updatePopularShows();
        if (theMovieDB) {
            dispatch(getShowTypeShows(theMovieDB));
        }
    }, [dispatch, theMovieDB]); // Re-runs only when the API client changes (dispatch is stable)

    useDynamicScrollExec(!!popularTvShows.length, () => {
        if (theMovieDB) {
            dispatch(getShowTypeShows(theMovieDB));
        }
    });

    const onTrendingClicked = useCallback((/* evt*/) => {
        if (!theMovieDB) { return; }
        dispatch(updateSelectedShowType({
            selectedShowType: SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING,
            tmdbInstance: theMovieDB
        }));
    }, [dispatch, theMovieDB]);

    const onPopularClicked = useCallback((/* evt*/) => {
        if (!theMovieDB) { return; }
        dispatch(updateSelectedShowType({
            selectedShowType: SHOW_FILTER_TYPE.SHOW_TYPE_POPULAR,
            tmdbInstance: theMovieDB
        }));
    }, [dispatch, theMovieDB]);

    const onRetry = useCallback(() => {
        if (theMovieDB) { dispatch(retryShows(theMovieDB)); }
    }, [dispatch, theMovieDB]);

    const isTrendingSelected = showType === SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING;
    const isPopularSelected = !isTrendingSelected;
    const isTrending = showType === SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING;

    return (
        <>

            <Helmet>
                <title>{isTrending ? t('home.titleTrending') : t('home.titlePopular')}</title>
            </Helmet>
            {/* The page has no visible heading (the Popular/Trending switch is the title): give screen readers one */}
            <h1 className="sr-only">{isTrending ? t('home.headingTrending') : t('home.headingPopular')}</h1>
            <ShowsGridView
                shows={popularTvShows}
                onPopularClicked={onPopularClicked}
                onTrendingClicked={onTrendingClicked}
                isPopularSelected={isPopularSelected}
                isTrendingSelected={isTrendingSelected}
                showHomeFilters={showHomeFilters}
            />
            {listFailed && <LoadFailedNotice variant="list" onRetry={onRetry} />}
            {!!popularTvShows.length && <DemoEndNotice />}
        </>
    );
}

export default PopularTvShowsContainer;
