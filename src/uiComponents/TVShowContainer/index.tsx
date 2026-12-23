import { useEffect, useState, type JSX } from 'react';
import { SeasonBadge } from '../base/AirStatus';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

import TVSeasonsSideNav, { TvSeasonsNavBarListItem } from '../TVSeasonsNavBar';

import { useAppDispatch } from '../../hooks/redux';
import { useSelector } from 'react-redux';

import './styles.scss';
import { getCurrentShowInfo } from '../PopularTvShowsContainer/actionCreators';
import { selectCurrentShow } from '../PopularTvShowsContainer/selectors';
import PeopleList, { FullCastList, PeopleCarousel } from '../base/PeopleList';
import ContentContainer, { ContextContainerText_H2 } from '../base/ContentContainer';
import { ArrowUpRight, CalendarDays, CalendarClock, Clock, Globe, Layers, Star, Tv } from 'lucide-react';
import BackgroundPageImages from '../base/BackgroundPageImages';
import TVRecentEpisodesTabs from '../RecentEpisodeTabs';
import TVContentMainContainer from '../TVContentMainContainer';
import { useScreenWidth } from '@/hooks/useScreenWidth';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import PageHero from '../base/PageHero';
import { HeroMenu } from '../base/PageHero/trail';
import ImageLoader from '../base/ImageLoader';
import { HeroSkeleton, PanelSkeleton, SidebarSkeleton } from '../base/Skeletons';
import { formatCountdown, formatLongDate, formatRuntime } from '@/utils/formatAirDate';
import type { Season } from '@/types/themoviedbTypes';
import type { AggregateCreditsResponse } from '@/modules/moviedb-promise-main/src';
import { keyCrew, splitCast, type PersonCard } from '@/utils/credits';

interface SideNavProps {
    fullWidth?: boolean;
    seasonsList: JSX.Element[];
}

function SideNav(props: SideNavProps) {
    return (
        <TVSeasonsSideNav fullWidth={props.fullWidth} header={'Seasons'}>
            {props.seasonsList}
        </TVSeasonsSideNav>
    );
}

const MAX_CAST = 24;

/** Language codes are shown by name ("English") where the browser knows it */
function languageName(code?: string) {
    if (!code) { return ''; }
    try {
        return new Intl.DisplayNames(undefined, { type: 'language' }).of(code) || code;
    } catch {
        return code;
    }
}

type TVSeasonsContainerPropsType = {
    showId: number;
}
function TVSeasonsContainer(props: TVSeasonsContainerPropsType) {
    const { showId } = props;
    const tvShow = useSelector(selectCurrentShow);
    const dispatch = useAppDispatch();
    const isMobileView = useScreenWidth(600);
    const [tmdbInstance] = useTheMovieDB();
    // The cast, tagged with the show it belongs to so a previous show's cast is never shown while the next one loads
    const [castState, setCastState] = useState<{ showId: number; cast: PersonCard[]; moreCast: PersonCard[]; crew: PersonCard[] }>({ showId: 0, cast: [], moreCast: [], crew: [] });

    useEffect(() => {
        if (tmdbInstance) {
            dispatch(getCurrentShowInfo({ showId, tmdbInstance }));
        }
    }, [dispatch, showId, tmdbInstance]);

    useEffect(() => {
        if (!tmdbInstance) { return; }
        let cancelled = false;
        tmdbInstance.tvAggregateCredits({ id: showId }).then((credits: AggregateCreditsResponse) => {
            if (cancelled) { return; }
            const { featured, rest } = splitCast(credits, MAX_CAST);
            setCastState({ showId, cast: featured, moreCast: rest, crew: keyCrew(credits, 16) });
        }).catch(() => { if (!cancelled) { setCastState({ showId, cast: [], moreCast: [], crew: [] }); } });
        return () => { cancelled = true; };
    }, [showId, tmdbInstance]);

    // The store still holds the previous show until the new one arrives
    const isLoading = !tvShow || Number(tvShow.id) !== Number(showId);
    const castLoaded = castState.showId === showId;
    const cast = castLoaded ? castState.cast : [];
    const moreCast = castLoaded ? castState.moreCast : [];

    const {
        backdrop_path: backdropPath,
        created_by: createdBy = [],
        homepage,
        name,
        overview,
        seasons = [],
        genres = [],
        last_episode_to_air: lastAired,
        networks = [],
        next_episode_to_air: nextToAir,
        tagline,
        status,
        poster_path: posterPath,
    } = (isLoading ? {} : tvShow) as Partial<NonNullable<typeof tvShow>>;

    // Creators have their own row
    const createdByIds = createdBy.map((person) => person.id);
    const crew = (castLoaded ? castState.crew : []).filter((person) => !createdByIds.includes(person.id ?? -1));

    const now = new Date().getTime();
    const seasonsList = seasons.map((season: Season) => {
        const hasAired = !!season.air_date && new Date(season.air_date).getTime() < now;
        const year = season.air_date?.slice(0, 4);
        const details = [season.episode_count ? `${season.episode_count} episode${season.episode_count === 1 ? '' : 's'}` : '', year, season.vote_average ? `★ ${season.vote_average.toFixed(1)}` : ''].filter(Boolean).join(' · ');

        return (
            <TvSeasonsNavBarListItem key={season.id}>
                <Link className='TVSeasonsNavBarList-item-link show-season-link' key={season.id} to={`/show/${showId}/season/${season.season_number}`}>
                    <span className="show-season-text">
                        <span className="show-season-name">{season.name}</span>
                        {!!details && <span className="show-season-meta">{details}</span>}
                        {hasAired && nextToAir?.season_number === season.season_number && <SeasonBadge state="airing" />}
                        {!hasAired && <SeasonBadge state="upcoming" />}
                    </span>
                </Link>
            </TvSeasonsNavBarListItem>
        );
    });

    const airingSeason = seasons.find((season: Season) => !!season.air_date && new Date(season.air_date).getTime() < now && nextToAir?.season_number === season.season_number);
    const lastToAirSeason = seasons.find((season: Season) => season.season_number === lastAired?.season_number);
    const nextToAirSeason = seasons.find((season: Season) => season.season_number === nextToAir?.season_number);

    const firstYear = tvShow?.first_air_date?.slice(0, 4);
    const lastYear = tvShow?.last_air_date?.slice(0, 4);
    const years = !firstYear ? '' : (tvShow?.in_production || !lastYear || lastYear === firstYear) ? firstYear : `${firstYear} – ${lastYear}`;
    const runtime = formatRuntime(tvShow?.episode_run_time?.[0]);
    const seasonCount = tvShow?.number_of_seasons;
    const countdown = formatCountdown(nextToAir?.air_date);
    const spokenLanguages = (tvShow?.spoken_languages || []).map((language) => language.english_name || language.name).filter(Boolean).join(', ');
    const productionCompanies = tvShow?.production_companies || [];

    // "www." is noise in a label
    let siteHost: string;
    try { siteHost = homepage ? new URL(homepage).hostname.replace(/^www\./, '') : ''; } catch { siteHost = ''; }

    const sideNav = isLoading ? <TVSeasonsSideNav header="Seasons"><SidebarSkeleton rows={6} /></TVSeasonsSideNav> : <SideNav seasonsList={seasonsList} />;

    return (
        <BackgroundPageImages backdropPath={backdropPath || ''}>

            {!isMobileView && sideNav}
            <Helmet>
                <title>{name || 'Loading...'} - YATW</title>
                {!!overview && <meta name="description" content={overview.slice(0, 200)} />}
            </Helmet>

            <TVContentMainContainer>
                {isLoading ? (
                    <>
                        <HeroSkeleton withPoster />
                        <PanelSkeleton lines={3} />
                        <PanelSkeleton tall />
                    </>
                ) : (
                    <>
                        <PageHero image={backdropPath ? `https://image.tmdb.org/t/p/w1280${backdropPath}` : undefined} className="show-hero">
                            <div className="show-hero-layout">
                                {!!posterPath && (
                                    <div className="show-hero-poster">
                                        <ImageLoader src={`https://image.tmdb.org/t/p/w342${posterPath}`} alt={`Poster of ${name}`} aspectRatio="2/3" className="show-hero-poster-img" placeholderComp={<div className="show-hero-poster-img skeleton" />} fallbackComp={<div className="show-hero-poster-img skeleton" />} />
                                    </div>
                                )}
                                <div className="show-hero-info">
                                    <h1 className="page-hero-title">{name}</h1>
                                    {!!tagline && <p className="show-hero-tagline">{tagline}</p>}

                                    <ul className="page-hero-chips">
                                        {!!status && <li className="hero-chip" data-tone={status === 'Returning Series' ? 'live' : undefined}>{status}</li>}
                                        {!!airingSeason && <li className="hero-chip" data-tone="live"><span className="season-badge" data-state="airing">Now airing</span>{airingSeason.name}</li>}
                                        {!!years && <li className="hero-chip"><CalendarDays aria-hidden="true" />{years}</li>}
                                        {!!seasonCount && <li className="hero-chip"><Layers aria-hidden="true" />{seasonCount} season{seasonCount === 1 ? '' : 's'}</li>}
                                        {!!runtime && <li className="hero-chip"><Clock aria-hidden="true" />{runtime} / ep</li>}
                                        {!!countdown && <li className="hero-chip" data-tone="live"><CalendarClock aria-hidden="true" />Next episode: {countdown}</li>}
                                        {!!tvShow?.vote_average && <li className="hero-chip" data-tone="star"><Star aria-hidden="true" />{tvShow.vote_average.toFixed(1)}</li>}
                                    </ul>

                                    {genres.length > 0 && (
                                        <ul className="show-hero-genres" aria-label="Genres">
                                            {genres.map((genre) => <li key={genre.id}>{genre.name}</li>)}
                                        </ul>
                                    )}

                                    {!!overview && <p className="page-hero-overview">{overview}</p>}

                                    {isMobileView && seasons.length > 0 && (
                                        <div className="hero-menu-row">
                                            <HeroMenu
                                                label="Seasons"
                                                items={seasons.map((season: Season) => ({
                                                    key: season.id ?? season.season_number ?? 0,
                                                    to: `/show/${showId}/season/${season.season_number}`,
                                                    label: season.name || `Season ${season.season_number}`,
                                                    meta: [season.episode_count ? `${season.episode_count} episodes` : '', season.air_date?.slice(0, 4), season.vote_average ? `★ ${season.vote_average.toFixed(1)}` : ''].filter(Boolean).join(' · '),
                                                }))}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </PageHero>

                        <ContentContainer className="show-details-panel">
                            <ContextContainerText_H2>Details</ContextContainerText_H2>
                            <dl className="show-details">
                                {!!tvShow?.first_air_date && <div><dt>First aired</dt><dd>{formatLongDate(tvShow.first_air_date)}</dd></div>}
                                {!!tvShow?.last_air_date && <div><dt>Last aired</dt><dd>{formatLongDate(tvShow.last_air_date)}</dd></div>}
                                {!!tvShow?.number_of_episodes && <div><dt>Episodes</dt><dd>{tvShow.number_of_episodes}</dd></div>}
                                {!!tvShow?.type && <div><dt>Type</dt><dd>{tvShow.type}</dd></div>}
                                {!!tvShow?.vote_average && !!tvShow?.vote_count && <div><dt>Rating</dt><dd>{tvShow.vote_average.toFixed(1)} <small>from {tvShow.vote_count.toLocaleString()} votes</small></dd></div>}
                                {!!tvShow?.original_language && <div><dt>Original language</dt><dd>{languageName(tvShow.original_language)}</dd></div>}
                                {!!spokenLanguages && spokenLanguages !== languageName(tvShow?.original_language) && <div><dt>Spoken languages</dt><dd>{spokenLanguages}</dd></div>}
                                {!!tvShow?.origin_country?.length && <div><dt>Country</dt><dd>{tvShow.origin_country.join(', ')}</dd></div>}
                            </dl>
                            {!!siteHost && (
                                <a className="show-site-link" target="_blank" rel="noreferrer" href={homepage}>
                                    <span className="show-site-link-icon"><Globe aria-hidden="true" /></span>
                                    <span className="show-site-link-text">
                                        <small>Official website</small>
                                        <strong>{siteHost}</strong>
                                    </span>
                                    <ArrowUpRight className="show-site-link-arrow" aria-hidden="true" />
                                </a>
                            )}
                        </ContentContainer>

                        <TVRecentEpisodesTabs key={showId} lastAired={lastAired} lastToAirSeason={lastToAirSeason} nextToAir={nextToAir} nextToAirSeason={nextToAirSeason} showId={showId} />

                        {cast.length > 0 &&
                            <ContentContainer>
                                <PeopleCarousel peopleList={cast} title="Cast" showCharacter showEpisodes />
                                <FullCastList people={moreCast} />
                            </ContentContainer>
                        }

                        {crew.length > 0 &&
                            <ContentContainer>
                                <PeopleCarousel peopleList={crew} title="Key crew" showJob showEpisodes />
                            </ContentContainer>
                        }

                        {!!createdBy.length &&
                            <ContentContainer>
                                <PeopleList title="Created by" peopleList={createdBy} />
                            </ContentContainer>
                        }

                        {networks.length > 0 &&
                            <ContentContainer>
                                <ContextContainerText_H2>{networks.length > 1 ? 'Networks' : 'Network'}</ContextContainerText_H2>
                                <ul className="show-networks">
                                    {networks.map((network) => (
                                        <li className="show-network" key={network.id}>
                                            <span className="show-network-logo">
                                                {network.logo_path
                                                    ? <img src={`https://image.tmdb.org/t/p/w200${network.logo_path}`} alt="" loading="lazy" />
                                                    : <Tv aria-hidden="true" />}
                                            </span>
                                            <span className="show-network-name">{network.name}</span>
                                        </li>
                                    ))}
                                </ul>
                            </ContentContainer>
                        }

                        {productionCompanies.length > 0 &&
                            <ContentContainer>
                                <ContextContainerText_H2>Production</ContextContainerText_H2>
                                <ul className="show-networks">
                                    {productionCompanies.map((company) => (
                                        <li className="show-network" key={company.id}>
                                            <span className="show-network-logo">
                                                {company.logo_path
                                                    ? <img src={`https://image.tmdb.org/t/p/w200${company.logo_path}`} alt="" loading="lazy" />
                                                    : <Tv aria-hidden="true" />}
                                            </span>
                                            <span className="show-network-name">{company.name}</span>
                                        </li>
                                    ))}
                                </ul>
                            </ContentContainer>
                        }

                    </>
                )}
            </TVContentMainContainer>

        </BackgroundPageImages>
    );
}

export default TVSeasonsContainer;
