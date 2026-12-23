import React, { useEffect, useState } from 'react';
import { getTVSeasonsNavBarEpisodeItems } from '../TVSeasonsNavBar/episodeNavItems';

import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';


import TVSeasonsSideNav from '../TVSeasonsNavBar';

import './styles.scss';
import { Season, Episode } from '@/types/themoviedbTypes';
import ContentContainer, { ContextContainerText_H1 } from '../base/ContentContainer';
import IconWithText from '../base/IconWIthText';
import { ArrowLeftToLine, ChevronDownIcon, Star, Tv } from 'lucide-react';
import { formatLongDate, formatRuntime } from '@/utils/formatAirDate';
import { EpisodeAirDate } from '../base/AirStatus';
import { ShowResponse } from '@/modules/moviedb-promise-main/dist';

import { type CarouselApi } from "@/components/ui/carousel"
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import BreadCrumbSeasons from '../base/BreadcrumbSeasons';
import { Poster, TvSeasonImagesResponse, Video, VideosResponse } from '@/modules/moviedb-promise-main/src';
import BackgroundPageImages from '../base/BackgroundPageImages';
import { useScreenWidth } from '@/hooks/useScreenWidth';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent } from '@radix-ui/react-dropdown-menu';
import TVContentMainContainer from '../TVContentMainContainer';
import VideosDialogListContent from '../SharedComponents';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import { useAppSelector } from '@/hooks/redux';
import { selectIsYoutubeEnabled } from '../AppContainer/selectors';
import usePrevious from '@/hooks/usePrevious';
import ImageLoader from '../base/ImageLoader';
import { PlaceholderPosterImageSVG } from '../base/PlaceHolderImageSVG';


function getStatusText(season: Season, currentDate: number, lastEpisode?: Episode) {
    let statusText = '';
    // If there is not a season air_date, then the status text should be 'Announced'
    // If there there is a season air_date that is before the current data, the status text should be 'Scheduled'
    // If the air_date of the last episode is after the current date, the status text should be 'Airing now'
    if (!season?.air_date) {
        statusText = 'Announced';
    } else if (lastEpisode?.air_date) {
        statusText = new Date(lastEpisode.air_date).getTime() > currentDate ? 'Airing now' : 'Aired';
    } else if (new Date(season.air_date).getTime() < currentDate) {
        statusText = 'Scheduled';
    }
    return statusText;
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

type TVSeasonContainerPropsType = {
    seasonNumber: number;
    showId: string;
}

const MAX_CAROUSEL_POSTERS = 12;

function TVSeasonOverviewContainer(props: TVSeasonContainerPropsType) {
    const { seasonNumber, showId } = props;

    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [seasonName, setSeasonName] = useState('');
    const [selectedEpisode, setSelectedEpisode] = useState<Episode>({});
    const [currentDate] = useState(new Date().getTime());
    const [tvShow, setTvShow] = useState<ShowResponse>({});
    const [seasonImages, setSeasonImages] = useState<Poster[]>([]);
    const [seasonVideos, setSeasonVideos] = useState<Video[]>([]);
    const isMobileView = useScreenWidth(600);
    const isVideoFeatureEnabled = useAppSelector(selectIsYoutubeEnabled);
    const prevIsVideoFeatureEnabled = usePrevious(isVideoFeatureEnabled);



    const [season, setSeason] = useState<Season>({});
    const [api, setApi] = React.useState<CarouselApi>();

    const [movieDbApi] = useTheMovieDB();

    if (!!prevIsVideoFeatureEnabled && !isVideoFeatureEnabled && !!seasonVideos.length) {
        setSeasonVideos([]);
    }

    const epiClick = (index: number) => {
        const episodeNumber = selectedEpisode?.episode_number || 0;
        if ((episodeNumber || 0) - 1 !== index && episodes[index]) {
            setSelectedEpisode(episodes[index]);
        }
    };

    //  TODO: Move this to its own custom hook
    React.useEffect(() => {
        let intervalId: NodeJS.Timeout | undefined;

        function setupAutoScroll() {
            if (api) {
                intervalId = setInterval(() => {
                    api.scrollNext();
                }, 5000)
            }
        }
        function clearAutoScroll() {
            clearInterval(intervalId);
        }

        if (api) {
            setupAutoScroll();
            api.on('pointerDown', clearAutoScroll)
            api.on('pointerUp', setupAutoScroll)
        }

        return () => {
            if (intervalId) {
                clearInterval(intervalId);
            }
            if (api) {
                api.off('pointerDown', clearAutoScroll);
                api.off('pointerUp', setupAutoScroll)
            }
        }
    }, [api])


    useEffect(
        // TODO: Move all of this logic to the action Creators
        () => {
            movieDbApi?.seasonInfo({ id: showId, season_number: seasonNumber }).then((season: Season) => {
                setEpisodes(season.episodes || []);
                setSeasonName(season.name || '');
                setSelectedEpisode((season?.episodes && season.episodes[0]) || {});
                setSeason(season);
            });

            movieDbApi?.tvInfo({ id: showId }).then((tvShow: ShowResponse) => {
                setTvShow(tvShow);
            })

            movieDbApi?.seasonImages({ id: showId, season_number: seasonNumber }).then((resp: TvSeasonImagesResponse) => {
                if (resp.posters) { setSeasonImages(resp.posters); }
            });
        },
        [movieDbApi, showId, seasonNumber], // Run Only Once?
    );

    // Videos are opt-in (Settings > Youtube Integration) and fetched separately so toggling the setting doesn't reload the season
    useEffect(() => {
        if (!isVideoFeatureEnabled || !movieDbApi) { return; }
        let cancelled = false;
        movieDbApi.seasonVideos({ id: showId, season_number: seasonNumber }).then((resp: VideosResponse) => {
            if (!cancelled) { setSeasonVideos(resp.results || []); }
        }).catch(() => {
            if (!cancelled) { setSeasonVideos([]); }
        });
        return () => { cancelled = true; };
    }, [movieDbApi, showId, seasonNumber, isVideoFeatureEnabled]);

    const episodesList = getTVSeasonsNavBarEpisodeItems({
        activeItemId: 'overview',
        currentDate,
        epiClickFn: epiClick,
        episodes,
        seasonNumber,
        showId,
    })

    // The season's own overview, falling back to the one on the show (matched by season number: the list index is off when there is no Season 0)
    const seasonOverview = season?.overview || tvShow?.seasons?.find((item) => item.season_number === seasonNumber)?.overview;
    const airedCount = episodes.filter((episode) => !!episode.air_date && new Date(episode.air_date).getTime() <= currentDate).length;
    // Capped because every slide is loaded up front (see `eager` below)
    const englishPosters = seasonImages.filter((image) => image.iso_639_1 === 'en').slice(0, MAX_CAROUSEL_POSTERS);
    const lastEpisode = season?.episodes?.at(-1);
    const statusText = getStatusText(season, currentDate, lastEpisode)

    const title = ((tvShow.name && seasonNumber && seasonName) && `${tvShow.name} | Season (${seasonNumber}) ${seasonName} | Overview ` || "Loading ....") + ' - YATW'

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
                <ContentContainer className="TVSeasonOverviewContent-cont">
                    <BreadCrumbSeasons showId={showId} seasonNumber={seasonNumber} seasonName={seasonName} tvShow={tvShow} />
                    {
                        isMobileView ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger style={{ background: 'none' }}>
                                    <IconWithText>
                                        <ContextContainerText_H1>Overview</ContextContainerText_H1>
                                        <ChevronDownIcon className='bouncing-element' size={24} style={{ paddingLeft: '.8rem' }} />
                                    </IconWithText>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align='start' style={{ zIndex: 1 }}>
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
                            <ContextContainerText_H1>Overview</ContextContainerText_H1>
                        )
                    }

                    <div className="TVSeasonOverviewContent-overview-main-cont">
                        <div className='TVSeasonOverviewContent-overview-details-cont'>
                            <dl className="season-stats">
                                <div className="season-stat" data-stat="status">
                                    <dt>Status</dt>
                                    <dd data-state={statusText === 'Airing now' ? 'airing' : undefined}>{statusText || '-'}</dd>
                                </div>
                                <div className="season-stat">
                                    <dt>Premiered</dt>
                                    <dd>{formatLongDate(season?.air_date) || 'TBA'}</dd>
                                </div>
                                <div className="season-stat">
                                    <dt>Episodes</dt>
                                    <dd>{episodes.length}{airedCount < episodes.length && airedCount > 0 ? <span className="season-stat-note"> · {airedCount} aired</span> : null}</dd>
                                </div>
                                <div className="season-stat">
                                    <dt>Rating</dt>
                                    <dd>{season?.vote_average ? <><Star aria-hidden="true" className="season-stat-star" />{season.vote_average.toFixed(1)}</> : 'Not rated'}</dd>
                                </div>
                            </dl>

                            {!!seasonOverview &&
                                <section className="season-about">
                                    <h2>About this season</h2>
                                    <p>{seasonOverview}</p>
                                </section>
                            }
                        </div>
                        <div className='TVSeasonOverviewContent-overview-seasonImages-cont'>
                            <Carousel opts={{ loop: true, align: 'center' }} setApi={setApi}>
                                <CarouselContent>
                                    {
                                        englishPosters.map((image, idx, arr) => {
                                            return (
                                                <CarouselItem key={image.file_path ?? idx} className='TVSeasonOverviewContent-overview-seasonImages-img-cont'>
                                                    {image.file_path ?
                                                        <ImageLoader
                                                            src={`https://image.tmdb.org/t/p/w300${image.file_path}`}
                                                            alt={`Poster image of ${tvShow.name}`}
                                                            className='TVSeasonOverviewContent-overview-seasonImages-img'
                                                            aspectRatio='2/3'
                                                            // Slides rotate in from off-screen, so load them all up front: otherwise each one would pop in as it arrives
                                                            eager
                                                            placeholderComp={<PlaceholderPosterImageSVG className='animate-pulse TVSeasonOverviewContent-overview-seasonImages-img' />}
                                                            fallbackComp={<PlaceholderPosterImageSVG className='TVSeasonOverviewContent-overview-seasonImages-img' />}
                                                        />
                                                        : <PlaceholderPosterImageSVG className='TVSeasonOverviewContent-overview-seasonImages-img' />
                                                    }
                                                    <p className="season-poster-count">{idx + 1} / {arr.length}</p>
                                                </CarouselItem>
                                            );
                                        })
                                    }
                                </CarouselContent>
                            </Carousel>
                        </div>
                    </div>
                </ContentContainer>

                {!!episodes.length &&
                    <ContentContainer className="season-episodes">
                        <h2 className="season-episodes-title">Episodes <span>{episodes.length}</span></h2>
                        <ol className="season-episodes-grid">
                            {episodes.map((episode, idx) => {
                                const isUpcoming = !!episode.air_date && new Date(episode.air_date).getTime() > currentDate;
                                const meta = [formatRuntime(episode.runtime)].filter(Boolean);
                                return (
                                    <li key={episode.id} style={{ '--i': idx % 8 } as React.CSSProperties}>
                                        <Link
                                            className="season-episode-card"
                                            to={`/show/${showId}/season/${seasonNumber}/episode/${episode.episode_number}`}
                                        >
                                            <div className="season-episode-still">
                                                {episode.still_path ?
                                                    <ImageLoader
                                                        src={`https://image.tmdb.org/t/p/w300${episode.still_path}`}
                                                        alt=""
                                                        aspectRatio='16/9'
                                                        className='season-episode-img'
                                                        placeholderComp={<div className="season-episode-img skeleton" />}
                                                        fallbackComp={<div className="season-episode-img season-episode-img-empty"><Tv aria-hidden="true" /></div>}
                                                    />
                                                    : <div className="season-episode-img season-episode-img-empty"><Tv aria-hidden="true" /></div>
                                                }
                                                <span className="season-episode-number">{episode.episode_number}</span>
                                            </div>
                                            <div className="season-episode-info">
                                                <p className="season-episode-name">{episode.name}</p>
                                                <p className="season-episode-meta">
                                                    {isUpcoming && episode.air_date ? <EpisodeAirDate date={episode.air_date} /> : <span>{formatLongDate(episode.air_date)}</span>}
                                                    {meta.map((item) => <span key={item}>{item}</span>)}
                                                    {!!episode.vote_average && !isUpcoming && <span className="season-episode-rating"><Star aria-hidden="true" />{episode.vote_average.toFixed(1)}</span>}
                                                </p>
                                            </div>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                    </ContentContainer>
                }

                <VideosDialogListContent videos={seasonVideos} title='Season Videos' />
            </TVContentMainContainer>
        </BackgroundPageImages>
    );
}

export default TVSeasonOverviewContainer;
