

import { memo, useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

import { useDynamicScrollExec } from '@/hooks/useScrollPosition';
import { DemoEndNotice } from '../DemoMode';
import { useStickyToolbar } from '@/hooks/useScrollReveal';
import MovieItem from '../MovieItem';
import BackdropMosaic from '../base/BackdropMosaic';
import { ShowPeek } from './ShowPeek';
import { useShowPeek } from './ShowPeek/useShowPeek';
import { useGridColumns } from '@/hooks/useGridColumns';

// import action Creators
import { updateSelectedShowType, getShowTypeShows } from './actionCreators';

// import selectors
import { selectCurrentShowType, selectFilteredShows } from './selectors';

import './styles.scss';
import { SHOW_FILTER_TYPE, type Show } from '@/types/themoviedbTypes';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import ShowListFilters from './ShowListFilters';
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
}

/**
 * One poster in the list. Memoised: every poster that settles (and every 4 s timeout) re-renders the list, and on a long list that was
 * hundreds of cards each time. With the same props a card now skips it, so only the few at the edge of the reveal re-render.
 */
const ShowCard = memo(function ShowCard({ show, index, isRevealed, onSettled }: ShowCardProps) {
    return (
        <Link className='movie-item-link' to={`/show/${show.id}`} data-show-id={show.id} style={{ '--i': index % 20 } as CSSProperties}>
            <MovieItem {...show} isRevealed={isRevealed} revealDelayMs={(index % REVEAL_COLUMNS) * REVEAL_STAGGER_MS} onSettled={onSettled} />
        </Link>
    );
});

function ShowsGridView(props: ShowsGridViewProps) {
    const { t } = useI18n();
    // Posters arrive in whatever order the network delivers them. Reveal cards strictly in grid order instead: a card is
    // shown only once it and every card before it are ready, so a poster further down never appears before the ones above it.
    const [settledIds, setSettledIds] = useState<ReadonlySet<number>>(() => new Set());
    const markSettled = useCallback((id: number) => {
        setSettledIds((previous) => previous.has(id) ? previous : new Set(previous).add(id));
    }, []);
    let revealedCount = 0;
    while (revealedCount < props.shows.length && settledIds.has(props.shows[revealedCount].id)) {
        revealedCount++;
    }

    // The Popular/Trending switch and filters stay reachable while scrolling: hidden on the way down, back as soon as you scroll up a bit
    const toolbarProps = useStickyToolbar();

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
                <div className="show-type-switch" role="group" aria-label={t('home.showList')} data-selected={props.isTrendingSelected ? 'trending' : 'popular'}>
                    <span className="show-type-switch-thumb" aria-hidden="true" />
                    <button type="button" aria-pressed={props.isPopularSelected} onClick={props.onPopularClicked}><Sparkles aria-hidden="true" />{t('home.popular')}</button>
                    <button type="button" aria-pressed={props.isTrendingSelected} onClick={props.onTrendingClicked}><Flame aria-hidden="true" />{t('home.trending')}</button>
                </div>
                {/* Same row as the switch: right-aligned on wide screens, wrapping underneath on narrow ones */}
                {!!props.showHomeFilters && <ShowListFilters />}
            </div>
          </div>


            <div className="popular-tv-shows" ref={setGrid} {...gridProps}>
                {
                    props.shows.map((currentTvShow, idx) => (
                        <ShowCard key={currentTvShow.id} show={currentTvShow} index={idx} isRevealed={idx < revealedCount} onSettled={markSettled} />
                    ))
                }
                {!!peek && <ShowPeek key={peek.show.id} peek={peek} onClose={close} />}
            </div>
        </div>
    );
}


function PopularTvShowsContainer(/*props*/) {
    const popularTvShows = useAppSelector(selectFilteredShows);
    const showType = useAppSelector(selectCurrentShowType);
    const showHomeFilters = useAppSelector(selectIsHomeFiltersEnabled);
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
            {!!popularTvShows.length && <DemoEndNotice />}
        </>
    );
}

export default PopularTvShowsContainer;
