

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

import { useDynamicScrollExec } from '@/hooks/useScrollPosition';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import MovieItem from '../MovieItem';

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

function ShowsGridView(props: ShowsGridViewProps) {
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
    const { revealed, scrolled } = useScrollReveal();
    const toolbarRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        // Stick just under the app header, whatever its height is (it is taller on phones, where the search drops to its own row)
        const header = document.querySelector<HTMLElement>('.app-header');
        const toolbar = toolbarRef.current;
        if (!header || !toolbar) { return; }
        const setOffset = () => toolbar.style.setProperty('--toolbar-top', `${header.offsetHeight}px`);
        setOffset();
        const observer = new ResizeObserver(setOffset);
        observer.observe(header);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="tv-series">
          <div className="tv-series-toolbar" ref={toolbarRef} data-hidden={revealed ? undefined : 'true'} data-scrolled={scrolled ? 'true' : undefined}>
            <div className="tv-series-filters">
                <div className="show-type-switch" role="group" aria-label="Show list" data-selected={props.isTrendingSelected ? 'trending' : 'popular'}>
                    <span className="show-type-switch-thumb" aria-hidden="true" />
                    <button type="button" aria-pressed={props.isPopularSelected} onClick={props.onPopularClicked}><Sparkles aria-hidden="true" />Popular</button>
                    <button type="button" aria-pressed={props.isTrendingSelected} onClick={props.onTrendingClicked}><Flame aria-hidden="true" />Trending</button>
                </div>
                {/* Same row as the switch: right-aligned on wide screens, wrapping underneath on narrow ones */}
                {!!props.showHomeFilters && <ShowListFilters />}
            </div>
          </div>


            <div className="popular-tv-shows">
                {
                    props.shows.map((currentTvShow, idx) => (
                        <Link className='movie-item-link' key={currentTvShow.id} to={`/show/${currentTvShow.id}`} style={{ '--i': idx % 20 } as CSSProperties}>
                            <MovieItem {...currentTvShow} isRevealed={idx < revealedCount} revealDelayMs={(idx % REVEAL_COLUMNS) * REVEAL_STAGGER_MS} onSettled={markSettled} />
                        </Link>
                    ))
                }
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
    const pageName = showType === SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING ? 'Trending' : 'Popular';

    return (
        <>

            <Helmet>
                <title>{`${pageName} TV Shows - YATW`}</title>
            </Helmet>
            <ShowsGridView
                shows={popularTvShows}
                onPopularClicked={onPopularClicked}
                onTrendingClicked={onTrendingClicked}
                isPopularSelected={isPopularSelected}
                isTrendingSelected={isTrendingSelected}
                showHomeFilters={showHomeFilters}
            />
        </>
    );
}

export default PopularTvShowsContainer;
