import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getTVSeasonsNavBarEpisodeItems } from '../TVSeasonsNavBar/episodeNavItems';
import { Helmet } from 'react-helmet-async';

import { Link } from 'react-router-dom';

import TVSeasonsSideNav from '../TVSeasonsNavBar';

import './styles.scss';
import { Season, Episode } from '../../types/themoviedbTypes';
import { PeopleCarousel } from '../base/PeopleList';
import ContentContainer from '../base/ContentContainer';
import IconWithText from '../base/IconWIthText';
import { ArrowLeftToLine, CalendarDays, ChevronDownIcon, ChevronLeft, ChevronRight, Clock, Star } from 'lucide-react';
import { formatLongDate, formatRuntime } from '@/utils/formatAirDate';
import ImageLoader from '../base/ImageLoader';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent } from '@radix-ui/react-dropdown-menu';
import { ShowResponse } from '@/modules/moviedb-promise-main/dist';

import BreadCrumbSeasons from '../base/BreadcrumbSeasons';
import { useScreenWidth } from '@/hooks/useScreenWidth';
import { EpisodeVideosResponse, Video } from '@/modules/moviedb-promise-main/src';
import BackgroundPageImages from '../base/BackgroundPageImages';
import TVContentMainContainer from '../TVContentMainContainer';
import VideosDialogListContent from '../SharedComponents';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import { useAppSelector } from '@/hooks/redux';
import { selectIsYoutubeEnabled } from '../AppContainer/selectors';
import usePrevious from '@/hooks/usePrevious';



type TVSeasonContainerPropsType = {
    seasonNumber: number;
    showId: string;
    episodeNumber: number;
}

type TvEpisodeSideNavProps = {
    episodesList: React.ReactNode
    showId: number | string;
    selectedEpisode: Episode;
    fullWidth?: boolean;
    showBreadCrumb?: boolean;
}

function TvEpisodeSideNav(props: TvEpisodeSideNavProps) {
    const { showBreadCrumb = true } = props;

    const breadCrumbElem = !!showBreadCrumb && (
        <Link to={`/show/${props.showId}/`}>
            <div className="navbar-back icon-back TVSeasonsNavBar-title">
                <IconWithText>
                    <ArrowLeftToLine /> {/** Centralize this logic? */}
                    <span className='TVSeasonsNavBar-title-value'>Show</span>
                </IconWithText>
            </div>
        </Link>
    ) || null;

    return (
        <TVSeasonsSideNav
            activeItemId={props.selectedEpisode.id}
            fullWidth={props.fullWidth}
            breadCrumbElem={breadCrumbElem}
        >
            {props.episodesList}
        </TVSeasonsSideNav>
    );
}

function TVSeasonContainer(props: TVSeasonContainerPropsType) {
    const { seasonNumber, showId, episodeNumber: episodeNumberPropValue } = props;

    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [seasonName, setSeasonName] = useState('');
    const [selectedEpisode, setSelectedEpisode] = useState<Episode>({});
    const [currentDate] = useState(new Date().getTime());
    const [tvShow, setTvShow] = useState<ShowResponse>({});
    // const [seasonImages, setSeasonImages] = useState<TvSeasonRequest[]>([]);
    const [episodeVideos, setEpisodeVideos] = useState<Video[]>([]);
    const isMobileView = useScreenWidth(600);
    const [movieDbApi] = useTheMovieDB();

    const isVideoFeatureEnabled = useAppSelector(selectIsYoutubeEnabled);
    const prevIsVideoFeatureEnabled = usePrevious(isVideoFeatureEnabled);

    // Effects below must not re-fetch when the episode changes, but do need the latest episode numbers when they run
    const episodeNumberRef = useRef(episodeNumberPropValue);
    const selectedEpisodeNumberRef = useRef(selectedEpisode?.episode_number);
    useEffect(() => {
        episodeNumberRef.current = episodeNumberPropValue;
        selectedEpisodeNumberRef.current = selectedEpisode?.episode_number;
    });

    if (!!prevIsVideoFeatureEnabled && !isVideoFeatureEnabled && !!episodeVideos.length) {
        setEpisodeVideos([]);
    }


    const epiClick = useCallback((episodeNumber: number) => {
        const existingEpisode = episodes.find((episode: Episode) => episode.episode_number === episodeNumber);
        if (existingEpisode) {
            setSelectedEpisode(existingEpisode);
        }
    }, [episodes]);


    useEffect(
        // TODO: Move all of this logic to the action Creators

        () => {
            movieDbApi?.seasonInfo({ id: showId, season_number: seasonNumber }).then((season: Season) => {
                setEpisodes(season.episodes || []);
                setSeasonName(season.name || '');

                const curEpisode = season.episodes?.find((episode: Episode) => episode.episode_number === episodeNumberRef.current);
                if (curEpisode || season.episodes?.[0]) {
                    setSelectedEpisode(curEpisode || (season.episodes as Episode[])[0]);
                }
            });

            movieDbApi?.tvInfo({ id: showId }).then((tvShow: ShowResponse) => {
                setTvShow(tvShow);
            })
        },
        [movieDbApi, showId, seasonNumber], // Run Only Once
    );

    useEffect(() => {
        const currEpisodeNum =
            episodeNumberPropValue
            || selectedEpisodeNumberRef.current
            // || tvShow?.seasons?.[seasonNumber]?.episodes?.[0]?.episode_number
            || 1;
        // movieDbApi.episodeImages({ id: showId, season_number: seasonNumber, episode_number: currEpisodeNum }).then((resp) => {
        //     setSeasonImages(resp.stills);
        // });
        // TODO: Move this logic to the action Creators
        if (!isVideoFeatureEnabled || !movieDbApi) { return; }
        let cancelled = false; // ignore a slow response for an episode we've already left
        movieDbApi.episodeVideos({ id: showId, season_number: seasonNumber, episode_number: currEpisodeNum }).then((videos: EpisodeVideosResponse) => {
            if (!cancelled) { setEpisodeVideos((videos.results || []) as Video[]); }
        }).catch(() => {
            if (!cancelled) { setEpisodeVideos([]); }
        });
        return () => { cancelled = true; };
    },
        [movieDbApi, showId, seasonNumber, episodeNumberPropValue, isVideoFeatureEnabled],
    );


    const episodesList = getTVSeasonsNavBarEpisodeItems({
        activeItemId: selectedEpisode.id as number,
        currentDate,
        epiClickFn: epiClick,
        episodes,
        seasonNumber,
        showId
    });

    const selectedIndex = episodes.findIndex((episode) => episode.id === selectedEpisode.id);
    const previousEpisode = selectedIndex > 0 ? episodes[selectedIndex - 1] : undefined;
    const nextEpisode = selectedIndex >= 0 ? episodes[selectedIndex + 1] : undefined;

    const title = (tvShow?.name && Number.isInteger(seasonNumber) && Number.isInteger(selectedEpisode.episode_number) && selectedEpisode.name) &&
        `${tvShow.name} | Season ${seasonNumber} | (${selectedEpisode.episode_number}) ${selectedEpisode.name}` || 'Loading...' + " - YATW"

    return (
        <BackgroundPageImages backdropPath={selectedEpisode.still_path || ''}>
            <Helmet>
                <title>{title}</title>
            </Helmet>
            {
                !isMobileView && (
                    <TvEpisodeSideNav
                        episodesList={episodesList}
                        showId={showId}
                        selectedEpisode={selectedEpisode}
                    />
                )
            }

            <TVContentMainContainer>
                <ContentContainer className='TVSeasonContainerName-Cont'>
                    <BreadCrumbSeasons showId={showId} seasonNumber={seasonNumber} seasonName={seasonName} tvShow={tvShow} />
                    {
                        isMobileView ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger style={{ background: 'none' }}>
                                    <IconWithText>
                                        <h1 className="TVSeasonContainerName-Name">{selectedEpisode.name}</h1>
                                        <ChevronDownIcon className='bouncing-element' size={24} style={{ paddingLeft: '.8rem' }} />
                                    </IconWithText>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" style={{ zIndex: 1 }}>
                                    {
                                        !!isMobileView && (
                                            <TvEpisodeSideNav
                                                episodesList={episodesList}
                                                showId={showId}
                                                selectedEpisode={selectedEpisode}
                                                fullWidth
                                                showBreadCrumb={false}
                                            />
                                        )
                                    }

                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <h1 className="TVSeasonContainerName-Name">{selectedEpisode.name}</h1>
                        )
                    }

                    <ul className="episode-meta">
                        <li className="episode-meta-chip episode-meta-code">S{seasonNumber} · E{selectedEpisode.episode_number}</li>
                        {!!selectedEpisode.air_date && <li className="episode-meta-chip"><CalendarDays aria-hidden="true" />{formatLongDate(selectedEpisode.air_date)}</li>}
                        {!!selectedEpisode.runtime && <li className="episode-meta-chip"><Clock aria-hidden="true" />{formatRuntime(selectedEpisode.runtime)}</li>}
                        {!!selectedEpisode.vote_average && <li className="episode-meta-chip episode-meta-rating"><Star aria-hidden="true" />{selectedEpisode.vote_average.toFixed(1)}</li>}
                    </ul>

                    <div className="episode-body" data-has-still={!!selectedEpisode.still_path}>
                        <p className="TVSeasonContainerName-Overview">{selectedEpisode.overview || 'No overview is available for this episode yet.'}</p>
                        {!!selectedEpisode.still_path &&
                            <ImageLoader
                                key={selectedEpisode.still_path}
                                src={`https://image.tmdb.org/t/p/w500${selectedEpisode.still_path}`}
                                alt={`Still from ${selectedEpisode.name}`}
                                aspectRatio='16/9'
                                className='episode-still'
                                placeholderComp={<div className="episode-still skeleton" />}
                                fallbackComp={<div className="episode-still" />}
                            />
                        }
                    </div>

                    {(previousEpisode || nextEpisode) && (
                        <nav className="episode-pager" aria-label="Episodes">
                            {previousEpisode ? (
                                <Link className="episode-pager-link" to={`/show/${showId}/season/${seasonNumber}/episode/${previousEpisode.episode_number}`} onClick={() => epiClick(previousEpisode.episode_number as number)}>
                                    <ChevronLeft aria-hidden="true" />
                                    <span><small>Previous</small><strong>{previousEpisode.episode_number}. {previousEpisode.name}</strong></span>
                                </Link>
                            ) : <span />}
                            {nextEpisode ? (
                                <Link className="episode-pager-link episode-pager-next" to={`/show/${showId}/season/${seasonNumber}/episode/${nextEpisode.episode_number}`} onClick={() => epiClick(nextEpisode.episode_number as number)}>
                                    <span><small>Next</small><strong>{nextEpisode.episode_number}. {nextEpisode.name}</strong></span>
                                    <ChevronRight aria-hidden="true" />
                                </Link>
                            ) : <span />}
                        </nav>
                    )}
                </ContentContainer>


                <VideosDialogListContent videos={episodeVideos} title="Episode Videos" />


                {
                    !!selectedEpisode?.guest_stars?.length &&
                    <ContentContainer>
                        <PeopleCarousel peopleList={selectedEpisode.guest_stars} title="Guest Stars" showCharacter />
                    </ContentContainer>
                }
                {
                    !!selectedEpisode?.crew?.length &&
                    <ContentContainer>
                        <PeopleCarousel peopleList={selectedEpisode.crew} title="Crew" showJob />
                    </ContentContainer>
                }
            </TVContentMainContainer>
        </BackgroundPageImages>
    );
}

export default TVSeasonContainer;
