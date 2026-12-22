

import { useCallback, useEffect, type CSSProperties } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

import { useDynamicScrollExec } from '@/hooks/useScrollPosition';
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

function ShowsGridView(props: ShowsGridViewProps) {
    return (
        <div className="tv-series">
            <div className="tv-series-filters">
                <div className="show-type-switch" role="group" aria-label="Show list" data-selected={props.isTrendingSelected ? 'trending' : 'popular'}>
                    <span className="show-type-switch-thumb" aria-hidden="true" />
                    <button type="button" aria-pressed={props.isPopularSelected} onClick={props.onPopularClicked}><Sparkles aria-hidden="true" />Popular</button>
                    <button type="button" aria-pressed={props.isTrendingSelected} onClick={props.onTrendingClicked}><Flame aria-hidden="true" />Trending</button>
                </div>
            </div>

            {!!props.showHomeFilters && <ShowListFilters />}

            <div className="popular-tv-shows">
                {
                    props.shows.map((currentTvShow, idx) => (
                        <Link className='movie-item-link' key={currentTvShow.id} to={`/show/${currentTvShow.id}`} style={{ '--i': idx % 20 } as CSSProperties}>
                            <MovieItem {...currentTvShow} />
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
                <title>{pageName} TV Shows - YATW</title>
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
