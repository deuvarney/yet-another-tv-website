import React, { useEffect, useState } from 'react';
import { getTVSeasonsNavBarEpisodeItems } from '../TVSeasonsNavBar/episodeNavItems';
import { Helmet } from 'react-helmet-async';

import { Link } from 'react-router-dom';

import TVSeasonsSideNav from '../TVSeasonsNavBar';

import './styles.scss';
import { Season, Episode } from '../../types/themoviedbTypes';
import { PeopleCarousel } from '../base/PeopleList';
import ContentContainer from '../base/ContentContainer';
import IconWithText from '../base/IconWIthText';
import { ArrowLeftToLine, CalendarDays, ChevronLeft, ChevronRight, Clock, Star } from 'lucide-react';
import { formatLongDate, formatRuntime } from '@/utils/formatAirDate';
import { ShowResponse } from '@/modules/moviedb-promise-main/dist';

import PageHero from '../base/PageHero';
import { HeroMenu, HeroTrail } from '../base/PageHero/trail';
import { useHeaderPage } from '../HeaderTrail';
import { HeroSkeleton, PanelSkeleton, SidebarSkeleton } from '../base/Skeletons';
import { useScreenWidth } from '@/hooks/useScreenWidth';
import { EpisodeVideosResponse, Video } from '@/modules/moviedb-promise-main/src';
import BackgroundPageImages from '../base/BackgroundPageImages';
import TVContentMainContainer from '../TVContentMainContainer';
import VideosDialogListContent from '../SharedComponents';
import VideosOptInNotice from '../SharedComponents/VideosOptInNotice';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import { useAppSelector } from '@/hooks/redux';
import { selectIsYoutubeEnabled } from '../AppContainer/selectors';
import usePrevious from '@/hooks/usePrevious';
import { useI18n } from '@/i18n';
import { episodeTitle } from '@/utils/names';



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

function TVSeasonContainer(props: TVSeasonContainerPropsType) {
    const { seasonNumber, showId, episodeNumber: episodeNumberPropValue } = props;
    const { t, formatNumber, formatRating } = useI18n();

    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [seasonName, setSeasonName] = useState('');
    // Which season's data is on screen: until it matches the route the page shows its loading state
    const [loadedKey, setLoadedKey] = useState('');
    const [currentDate] = useState(new Date().getTime());
    const [tvShow, setTvShow] = useState<ShowResponse>({});
    // const [seasonImages, setSeasonImages] = useState<TvSeasonRequest[]>([]);
    const [episodeVideos, setEpisodeVideos] = useState<Video[]>([]);
    const isMobileView = useScreenWidth(600);
    const [movieDbApi] = useTheMovieDB();

    const isVideoFeatureEnabled = useAppSelector(selectIsYoutubeEnabled);
    const prevIsVideoFeatureEnabled = usePrevious(isVideoFeatureEnabled);

    if (!!prevIsVideoFeatureEnabled && !isVideoFeatureEnabled && !!episodeVideos.length) {
        setEpisodeVideos([]);
    }


    useEffect(
        // TODO: Move all of this logic to the action Creators

        () => {
            movieDbApi?.seasonInfo({ id: showId, season_number: seasonNumber }).then((season: Season) => {
                setEpisodes(season.episodes || []);
                setSeasonName(season.name || '');
                setLoadedKey(`${showId}/${seasonNumber}`);
            });

            movieDbApi?.tvInfo({ id: showId }).then((tvShow: ShowResponse) => {
                setTvShow(tvShow);
            })
        },
        [movieDbApi, showId, seasonNumber], // Run Only Once
    );

    // The episode shown comes straight from the route, so links, back/forward and the pager all stay in sync
    const selectedEpisode: Episode = episodes.find((episode) => episode.episode_number === episodeNumberPropValue) || episodes[0] || {};

    useEffect(() => {
        const currEpisodeNum = selectedEpisode.episode_number || episodeNumberPropValue || 1;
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
        [movieDbApi, showId, seasonNumber, episodeNumberPropValue, selectedEpisode.episode_number, isVideoFeatureEnabled],
    );


    const episodesList = getTVSeasonsNavBarEpisodeItems({
        activeItemId: selectedEpisode.id as number,
        currentDate,
        epiClickFn: () => undefined,
        episodes,
        seasonNumber,
        showId,
        t,
    });

    const selectedIndex = episodes.findIndex((episode) => episode.id === selectedEpisode.id);
    const previousEpisode = selectedIndex > 0 ? episodes[selectedIndex - 1] : undefined;
    const nextEpisode = selectedIndex >= 0 ? episodes[selectedIndex + 1] : undefined;
    const isLoading = loadedKey !== `${showId}/${seasonNumber}` || !tvShow.name || !selectedEpisode.id;

    // Once the title below has scrolled away, the header names the show, season and episode
    const headingRef = useHeaderPage(isLoading ? null : { showId, showName: tvShow.name, seasonNumber, seasonName, episodeNumber: selectedEpisode.episode_number, episodeName: selectedEpisode.name });
    const isUpcoming = !!selectedEpisode.air_date && new Date(selectedEpisode.air_date).getTime() > currentDate;

    const title = (tvShow?.name && Number.isInteger(seasonNumber) && Number.isInteger(selectedEpisode.episode_number) && selectedEpisode.name)
        ? t('episode.pageTitle', { show: tvShow.name, season: t('season.number', { number: seasonNumber }), number: String(selectedEpisode.episode_number), name: episodeTitle(selectedEpisode.name, selectedEpisode.episode_number, t) })
        : t('episode.pageTitleLoading')

    return (
        <BackgroundPageImages backdropPath={selectedEpisode.still_path || tvShow.backdrop_path || ''}>
            <Helmet>
                <title>{title}</title>
                {!!selectedEpisode.overview && <meta name="description" content={selectedEpisode.overview.slice(0, 200)} />}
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
                {isLoading ? (
                    <>
                        <HeroSkeleton />
                        <PanelSkeleton lines={2} />
                        <PanelSkeleton tall />
                    </>
                ) : (
                    <>
                        <PageHero image={selectedEpisode.still_path ? `https://image.tmdb.org/t/p/original${selectedEpisode.still_path}` : (tvShow.backdrop_path ? `https://image.tmdb.org/t/p/w1280${tvShow.backdrop_path}` : undefined)} className="episode-hero">
                            <HeroTrail showId={showId} showName={tvShow.name} seasonNumber={seasonNumber} seasonName={seasonName} />
                            <h1 className="page-hero-title" ref={headingRef}>{episodeTitle(selectedEpisode.name, selectedEpisode.episode_number, t)}</h1>
                            <ul className="page-hero-chips">
                                <li className="hero-chip" data-tone="accent">{t('episode.chip', { season: seasonNumber, episode: selectedEpisode.episode_number ?? 0 })}</li>
                                {!!selectedEpisode.air_date && <li className="hero-chip"><CalendarDays aria-hidden="true" />{isUpcoming ? t('airs.visible', { date: formatLongDate(selectedEpisode.air_date) }) : formatLongDate(selectedEpisode.air_date)}</li>}
                                {!!selectedEpisode.runtime && <li className="hero-chip"><Clock aria-hidden="true" />{formatRuntime(selectedEpisode.runtime)}</li>}
                                {!!selectedEpisode.vote_average && !isUpcoming && <li className="hero-chip" data-tone="star"><Star aria-hidden="true" />{formatRating(selectedEpisode.vote_average)}</li>}
                            </ul>
                            <p className={`page-hero-overview${selectedEpisode.overview ? '' : ' page-hero-overview-empty'}`}>{selectedEpisode.overview || t('episode.noOverview')}</p>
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
                                            active: episode.id === selectedEpisode.id,
                                        }))}
                                    />
                                </div>
                            )}
                        </PageHero>

                        {(previousEpisode || nextEpisode) && (
                            <nav className="episode-pager" aria-label={t('season.episodes')}>
                                {previousEpisode ? (
                                    <Link className="episode-pager-link" to={`/show/${showId}/season/${seasonNumber}/episode/${previousEpisode.episode_number}`}>
                                        <ChevronLeft aria-hidden="true" className="rtl:-scale-x-100" />
                                        <span><small>{t('episode.pagerPrevious')}</small><strong>{t('episode.pagerItem', { number: formatNumber(previousEpisode.episode_number ?? 0, { useGrouping: false }), name: previousEpisode.name ?? '' })}</strong></span>
                                    </Link>
                                ) : <span />}
                                {nextEpisode ? (
                                    <Link className="episode-pager-link episode-pager-next" to={`/show/${showId}/season/${seasonNumber}/episode/${nextEpisode.episode_number}`}>
                                        <span><small>{t('episode.pagerNext')}</small><strong>{t('episode.pagerItem', { number: formatNumber(nextEpisode.episode_number ?? 0, { useGrouping: false }), name: nextEpisode.name ?? '' })}</strong></span>
                                        <ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />
                                    </Link>
                                ) : <span />}
                            </nav>
                        )}

                        <VideosDialogListContent videos={episodeVideos} title={t('episode.videos')} />
                        <VideosOptInNotice scope="episode" />

                        {!!selectedEpisode?.guest_stars?.length &&
                            <ContentContainer>
                                <PeopleCarousel peopleList={selectedEpisode.guest_stars} title={t('episode.guestStars')} showCharacter />
                            </ContentContainer>
                        }
                        {!!selectedEpisode?.crew?.length &&
                            <ContentContainer>
                                <PeopleCarousel peopleList={selectedEpisode.crew} title={t('episode.crew')} showJob />
                            </ContentContainer>
                        }
                    </>
                )}
            </TVContentMainContainer>
        </BackgroundPageImages>
    );
}

export default TVSeasonContainer;
