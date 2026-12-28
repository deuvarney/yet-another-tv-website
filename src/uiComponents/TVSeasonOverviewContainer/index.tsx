import React, { useEffect, useState } from 'react';
import { getTVSeasonsNavBarEpisodeItems } from '../TVSeasonsNavBar/episodeNavItems';

import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useCalmMotion } from '@/hooks/useCalmMotion';


import TVSeasonsSideNav from '../TVSeasonsNavBar';

import './styles.scss';
import { Season, Episode } from '@/types/themoviedbTypes';
import ContentContainer, { ContextContainerText_H2 } from '../base/ContentContainer';
import IconWithText from '../base/IconWIthText';
import { ArrowLeftToLine, CalendarDays, Layers, Star, Tv } from 'lucide-react';
import { formatLongDate, formatRuntime } from '@/utils/formatAirDate';
import { EpisodeAirDate } from '../base/AirStatus';
import { ShowResponse } from '@/modules/moviedb-promise-main/dist';

import { type CarouselApi } from "@/components/ui/carousel"
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import PageHero from '../base/PageHero';
import { HeroMenu, HeroTrail, SeasonSwitcher } from '../base/PageHero/trail';
import { useHeaderPage } from '../HeaderTrail';
import { HeroSkeleton, PanelSkeleton, SidebarSkeleton } from '../base/Skeletons';
import { LoadFailedNotice } from '../LoadFailedNotice';
import { Poster, TvSeasonImagesResponse, Video, VideosResponse } from '@/modules/moviedb-promise-main/src';
import BackgroundPageImages from '../base/BackgroundPageImages';
import { useScreenWidth } from '@/hooks/useScreenWidth';
import TVContentMainContainer from '../TVContentMainContainer';
import VideosDialogListContent from '../SharedComponents';
import VideosOptInNotice from '../SharedComponents/VideosOptInNotice';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import { useAppSelector } from '@/hooks/redux';
import { selectIsDemoMode, selectIsSeasonRatingsEnabled, selectIsYoutubeEnabled } from '../AppContainer/selectors';
import usePrevious from '@/hooks/usePrevious';
import { useGridColumns } from '@/hooks/useGridColumns';
import SeasonRatings from '../base/SeasonRatings';
import ImageLoader from '../base/ImageLoader';
import { PlaceholderPosterImageSVG } from '../base/PlaceHolderImageSVG';
import { useI18n, type MessageKey } from '@/i18n';
import { episodeTitle, seasonTitle } from '@/utils/names';


function getStatusText(season: Season, currentDate: number, lastEpisode?: Episode): MessageKey | '' {
    let statusText: MessageKey | '' = '';
    // If there is not a season air_date, then the status text should be 'Announced'
    // If there there is a season air_date that is before the current data, the status text should be 'Scheduled'
    // If the air_date of the last episode is after the current date, the status text should be 'Airing now'
    if (!season?.air_date) {
        statusText = 'season.announced';
    } else if (lastEpisode?.air_date) {
        statusText = new Date(lastEpisode.air_date).getTime() > currentDate ? 'season.airingNow' : 'season.aired';
    } else if (new Date(season.air_date).getTime() < currentDate) {
        statusText = 'season.scheduled';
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
    const { t } = useI18n();

    const breadCrumbElem = !!showBreadCrumb && (
        <Link to={`/show/${props.showId}/`}>
            <div className="navbar-back icon-back TVSeasonsNavBar-title">
                <IconWithText>
                    <ArrowLeftToLine className="rtl:-scale-x-100" /> {/** Centralize this logic? */}
                    <span className='TVSeasonsNavBar-title-value'>{t('trail.show')}</span>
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

const EPISODE_PREVIEW_ROWS = 2;

function TVSeasonOverviewContainer(props: TVSeasonContainerPropsType) {
    const { seasonNumber, showId } = props;
    const { t, formatNumber, formatRating } = useI18n();

    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [seasonName, setSeasonName] = useState('');
    const [selectedEpisode, setSelectedEpisode] = useState<Episode>({});
    const [currentDate] = useState(new Date().getTime());
    const [tvShow, setTvShow] = useState<ShowResponse>({});
    const [seasonImages, setSeasonImages] = useState<Poster[]>([]);
    const [seasonVideos, setSeasonVideos] = useState<Video[]>([]);
    const isMobileView = useScreenWidth(600);
    const isVideoFeatureEnabled = useAppSelector(selectIsYoutubeEnabled);
    const isSeasonRatingsEnabled = useAppSelector(selectIsSeasonRatingsEnabled);
    const prevIsVideoFeatureEnabled = usePrevious(isVideoFeatureEnabled);



    const [season, setSeason] = useState<Season>({});
    // The sidebar already lists every episode, so the page only previews a couple of rows (unless asked, or there is little else here)
    const [episodeGrid, setEpisodeGrid] = useState<HTMLOListElement | null>(null);
    const gridColumns = useGridColumns(episodeGrid);
    const [expandedKey, setExpandedKey] = useState('');
    // Which season the data on screen belongs to: until it matches the route, the page shows its loading state
    const [loadedKey, setLoadedKey] = useState('');
    // The season (or its show) could not be loaded: the page says so instead of staying a skeleton. `attempt` asks again
    const [failedKey, setFailedKey] = useState('');
    const [attempt, setAttempt] = useState(0);
    const isDemoMode = useAppSelector(selectIsDemoMode);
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

    // The carousel moves on by itself every 5 seconds, which is too much for some people: it stays still in Calm mode, and
    // waits while the pointer is over it or focus is inside it (not just while it is being dragged)
    const calm = useCalmMotion();
    //  TODO: Move this to its own custom hook
    React.useEffect(() => {
        if (!api || calm) { return; }
        const root = api.rootNode();
        let intervalId: ReturnType<typeof setInterval> | undefined;

        function setupAutoScroll() {
            clearAutoScroll();
            intervalId = setInterval(() => {
                api?.scrollNext();
            }, 5000)
        }
        function clearAutoScroll() {
            clearInterval(intervalId);
        }
        const onFocusOut = (event: FocusEvent) => {
            if (!root.contains(event.relatedTarget as Node | null)) { setupAutoScroll(); }
        };

        setupAutoScroll();
        api.on('pointerDown', clearAutoScroll)
        api.on('pointerUp', setupAutoScroll)
        root.addEventListener('mouseenter', clearAutoScroll);
        root.addEventListener('mouseleave', setupAutoScroll);
        root.addEventListener('focusin', clearAutoScroll);
        root.addEventListener('focusout', onFocusOut);

        return () => {
            clearAutoScroll();
            api.off('pointerDown', clearAutoScroll);
            api.off('pointerUp', setupAutoScroll)
            root.removeEventListener('mouseenter', clearAutoScroll);
            root.removeEventListener('mouseleave', setupAutoScroll);
            root.removeEventListener('focusin', clearAutoScroll);
            root.removeEventListener('focusout', onFocusOut);
        }
    }, [api, calm])


    useEffect(
        // TODO: Move all of this logic to the action Creators
        () => {
            movieDbApi?.seasonInfo({ id: showId, season_number: seasonNumber }).then((season: Season) => {
                setEpisodes(season.episodes || []);
                setSeasonName(season.name || '');
                setSelectedEpisode((season?.episodes && season.episodes[0]) || {});
                setSeason(season);
                setLoadedKey(`${showId}/${seasonNumber}`);
            }).catch(() => setFailedKey(`${showId}/${seasonNumber}`));

            movieDbApi?.tvInfo({ id: showId }).then((tvShow: ShowResponse) => {
                setTvShow(tvShow);
            }).catch(() => setFailedKey(`${showId}/${seasonNumber}`));

            movieDbApi?.seasonImages({ id: showId, season_number: seasonNumber }).then((resp: TvSeasonImagesResponse) => {
                if (resp.posters) { setSeasonImages(resp.posters); }
            }).catch(() => undefined); // The posters are a bonus
        },
        [movieDbApi, showId, seasonNumber, attempt], // Run Only Once?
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
        t,
    })

    // The season's own overview, falling back to the one on the show (matched by season number: the list index is off when there is no Season 0)
    const seasonOverview = season?.overview || tvShow?.seasons?.find((item) => item.season_number === seasonNumber)?.overview;
    const airedCount = episodes.filter((episode) => !!episode.air_date && new Date(episode.air_date).getTime() <= currentDate).length;
    // Capped because every slide is loaded up front (see `eager` below)
    const englishPosters = seasonImages.filter((image) => image.iso_639_1 === 'en').slice(0, MAX_CAROUSEL_POSTERS);
    const lastEpisode = season?.episodes?.at(-1);
    const statusText = getStatusText(season, currentDate, lastEpisode)
    const isLoading = loadedKey !== `${showId}/${seasonNumber}` || !tvShow.name;
    const loadFailed = isLoading && failedKey === `${showId}/${seasonNumber}` && !isDemoMode;

    // Once the title below has scrolled away, the header names the show and season
    const headingRef = useHeaderPage(isLoading ? null : { showId, showName: tvShow.name, seasonNumber, seasonName });
    const pageKey = `${showId}/${seasonNumber}`;
    const hasLittleContent = !seasonOverview && englishPosters.length === 0;
    const previewCount = (gridColumns || 4) * EPISODE_PREVIEW_ROWS;
    // Showing just one or two more would be a silly thing to hide
    const canCollapse = !hasLittleContent && episodes.length > previewCount + 2;
    const isExpanded = !canCollapse || expandedKey === pageKey;
    const visibleEpisodes = isExpanded ? episodes : episodes.slice(0, previewCount);

    const title = (tvShow.name && seasonNumber !== undefined && seasonName) ? t('season.pageTitle', { show: tvShow.name, season: seasonTitle(seasonName, seasonNumber, t) }) : t('season.pageTitleLoading')

    return (
        <BackgroundPageImages backdropPath={selectedEpisode.still_path || tvShow.backdrop_path || ''}>
            <Helmet>

                <title>{title}</title>
                {!!seasonOverview && <meta name="description" content={seasonOverview.slice(0, 200)} />}
            </Helmet>

            {
                !isMobileView && (
                    <TvEpisodeSideNav
                        episodesList={isLoading ? [<SidebarSkeleton key="sk" rows={8} />] : episodesList}
                        showId={showId}
                        selectedEpisode={selectedEpisode}
                    />
                )
            }

            <TVContentMainContainer>
                {loadFailed ? (
                    <LoadFailedNotice onRetry={() => { setFailedKey(''); setAttempt((n) => n + 1); }} />
                ) : isLoading ? (
                    <>
                        <HeroSkeleton />
                        <PanelSkeleton lines={4} />
                        <PanelSkeleton tall />
                    </>
                ) : (
                    <>
                        <PageHero image={tvShow.backdrop_path ? `https://image.tmdb.org/t/p/w1280${tvShow.backdrop_path}` : undefined}>
                            <HeroTrail showId={showId} showName={tvShow.name} backOnly>
                                <SeasonSwitcher showId={showId} seasons={tvShow.seasons as Season[] | undefined} currentSeasonNumber={seasonNumber} nextToAir={tvShow.next_episode_to_air} />
                            </HeroTrail>
                            <h1 className="page-hero-title" ref={headingRef}>{seasonTitle(seasonName, seasonNumber, t)}</h1>
                            <ul className="page-hero-chips">
                                {!!statusText && <li className="hero-chip" data-tone={statusText === 'season.airingNow' ? 'live' : undefined}>{t(statusText)}</li>}
                                {!!season?.air_date && <li className="hero-chip"><CalendarDays aria-hidden="true" />{formatLongDate(season.air_date)}</li>}
                                <li className="hero-chip"><Layers aria-hidden="true" />{t('season.episodeCount', { count: episodes.length })}{airedCount < episodes.length && airedCount > 0 ? ` · ${t('season.airedCount', { count: airedCount })}` : ''}</li>
                                {!!season?.vote_average && <li className="hero-chip" data-tone="star"><Star aria-hidden="true" />{formatRating(season.vote_average)}</li>}
                            </ul>
                            {isMobileView && (
                                <div className="hero-menu-row">
                                    <HeroMenu
                                        label={t('season.episodes')}
                                        items={episodes.map((episode) => ({
                                            key: episode.id ?? episode.episode_number ?? 0,
                                            to: `/show/${showId}/season/${seasonNumber}/episode/${episode.episode_number}`,
                                            badge: episode.episode_number,
                                            label: episodeTitle(episode.name, episode.episode_number ?? 0, t),
                                            meta: !!episode.air_date && new Date(episode.air_date).getTime() > currentDate ? t('airs.visible', { date: formatLongDate(episode.air_date) }) : undefined,
                                        }))}
                                    />
                                </div>
                            )}
                        </PageHero>

                        {(!!seasonOverview || englishPosters.length > 0) && (
                            <ContentContainer className="TVSeasonOverviewContent-cont">
                                <div className="TVSeasonOverviewContent-overview-main-cont" data-has-posters={englishPosters.length > 0}>
                                    <div className='TVSeasonOverviewContent-overview-details-cont'>
                                        <ContextContainerText_H2>{t('season.about')}</ContextContainerText_H2>
                                        <p className="season-about-text">{seasonOverview || t('season.noOverview')}</p>
                                    </div>
                                    {englishPosters.length > 0 && (
                                        <div className='TVSeasonOverviewContent-overview-seasonImages-cont'>
                                            <Carousel aria-label={t('season.posters')} opts={{ loop: true, align: 'center' }} setApi={setApi}>
                                                <CarouselContent>
                                                    {
                                                        englishPosters.map((image, idx, arr) => {
                                                            return (
                                                                <CarouselItem key={image.file_path ?? idx} className='TVSeasonOverviewContent-overview-seasonImages-img-cont'>
                                                                    {image.file_path ?
                                                                        <ImageLoader
                                                                            src={`https://image.tmdb.org/t/p/w300${image.file_path}`}
                                                                            alt={t('search.posterAlt', { name: tvShow.name ?? '' })}
                                                                            className='TVSeasonOverviewContent-overview-seasonImages-img'
                                                                            aspectRatio='2/3'
                                                                            // Slides rotate in from off-screen, so load them all up front: otherwise each one would pop in as it arrives
                                                                            eager
                                                                            placeholderComp={<PlaceholderPosterImageSVG className='animate-pulse TVSeasonOverviewContent-overview-seasonImages-img' />}
                                                                            fallbackComp={<PlaceholderPosterImageSVG className='TVSeasonOverviewContent-overview-seasonImages-img' />}
                                                                        />
                                                                        : <PlaceholderPosterImageSVG className='TVSeasonOverviewContent-overview-seasonImages-img' />
                                                                    }
                                                                    <p className="season-poster-count">{t('season.posterCount', { current: idx + 1, total: arr.length })}</p>
                                                                </CarouselItem>
                                                            );
                                                        })
                                                    }
                                                </CarouselContent>
                                            </Carousel>
                                        </div>
                                    )}
                                </div>
                            </ContentContainer>
                        )}

                        {isSeasonRatingsEnabled && <SeasonRatings episodes={episodes} showId={showId} seasonNumber={seasonNumber} />}

                        {!!episodes.length &&
                            <ContentContainer className="season-episodes">
                                <h2 className="section-title">{t('season.episodes')} <span className="section-title-count">{formatNumber(episodes.length)}</span></h2>
                                <ol className="season-episodes-grid" ref={setEpisodeGrid}>
                                    {visibleEpisodes.map((episode, idx) => {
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
                                                                fallbackComp={<div className="season-episode-img season-episode-img-empty image-empty"><Tv aria-hidden="true" /></div>}
                                                            />
                                                            : <div className="season-episode-img season-episode-img-empty image-empty"><Tv aria-hidden="true" /></div>
                                                        }
                                                        <span className="season-episode-number">{formatNumber(episode.episode_number ?? 0, { useGrouping: false })}</span>
                                                    </div>
                                                    <div className="season-episode-info">
                                                        <p className="season-episode-name">{episodeTitle(episode.name, episode.episode_number, t)}</p>
                                                        <p className="season-episode-meta">
                                                            {isUpcoming && episode.air_date ? <EpisodeAirDate date={episode.air_date} /> : <span>{formatLongDate(episode.air_date)}</span>}
                                                            {meta.map((item) => <span key={item}>{item}</span>)}
                                                            {!!episode.vote_average && !isUpcoming && <span className="season-episode-rating"><Star aria-hidden="true" />{formatRating(episode.vote_average)}</span>}
                                                        </p>
                                                    </div>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ol>
                                {canCollapse && (
                                    <div className="season-episodes-more">
                                        <button type="button" aria-expanded={isExpanded} onClick={() => setExpandedKey(isExpanded ? '' : pageKey)}>
                                            {isExpanded ? t('season.showFewer') : t('season.showAll', { count: episodes.length })}
                                        </button>
                                        {!isExpanded && !isMobileView && <span>{t('season.sidebarHint')}</span>}
                                    </div>
                                )}
                            </ContentContainer>
                        }

                        <VideosDialogListContent videos={seasonVideos} title={t('season.videos')} />
                        <VideosOptInNotice scope="season" />
                    </>
                )}
            </TVContentMainContainer>
        </BackgroundPageImages>
    );
}

export default TVSeasonOverviewContainer;
