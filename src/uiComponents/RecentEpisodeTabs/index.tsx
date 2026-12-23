import { useState } from "react";
import { Episode, Season } from "@/types/themoviedbTypes";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@radix-ui/react-tabs";
import { CalendarDays, Clock, Star, Tv } from "lucide-react";
import { Link } from "react-router-dom";
import ContentContainer, { ContextContainerText_H2 } from "../base/ContentContainer";
import { EpisodeAirDate } from "../base/AirStatus";

import './styles.scss';
import ImageLoader from "../base/ImageLoader";
import { formatLongDate, formatRuntime } from "@/utils/formatAirDate";

interface RecentEpisodeImageProps {
    still_path: Episode["still_path"];
    name: Episode["name"];
}

function RecentEpisodeImage(props: RecentEpisodeImageProps) {
    return props.still_path ?
        <ImageLoader
            src={`https://image.tmdb.org/t/p/w500${props.still_path}`}
            alt={`Episode Image for ${props.name}`}
            className='RecentEpisodeTabContent-image'
            placeholderComp={<div className='RecentEpisodeTabContent-image skeleton' />}
            fallbackComp={<div className='RecentEpisodeTabContent-image RecentEpisodeTabContent-image-empty image-empty'><Tv aria-hidden="true" /></div>}
            aspectRatio="16/9"
        />
        : <div className='RecentEpisodeTabContent-image RecentEpisodeTabContent-image-empty image-empty'><Tv aria-hidden="true" /></div>;
}


interface RecentEpisodeTabContentProps {
    episode: Episode;
    isUpcoming?: boolean;
    seasonName?: string;
    seasonNumber?: number;
    showId: number | string;
}

function RecentEpisodeTabContent(props: RecentEpisodeTabContentProps) {
    const { episode, isUpcoming, seasonName, seasonNumber = 1, showId } = props;
    const runtime = formatRuntime(episode.runtime);
    return (
        <Link className='RecentEpisodeTabContent' to={`/show/${showId}/season/${seasonNumber}/episode/${episode.episode_number}`}>
            <RecentEpisodeImage still_path={episode.still_path} name={episode.name} />
            <div className='RecentEpisodeTabContent-info'>
                <p className='RecentEpisodeTabContent-season'>{seasonName || `Season ${seasonNumber}`}</p>
                <p className='RecentEpisodeTabContent-name'><span className='RecentEpisodeTabContent-number'>E{episode.episode_number}</span>{episode.name}</p>
                <ul className='RecentEpisodeTabContent-meta'>
                    {isUpcoming && episode.air_date
                        ? <li><EpisodeAirDate date={episode.air_date} withCountdown /></li>
                        : !!episode.air_date && <li><CalendarDays aria-hidden="true" />{formatLongDate(episode.air_date)}</li>}
                    {!!runtime && <li><Clock aria-hidden="true" />{runtime}</li>}
                    {!!episode.vote_average && !isUpcoming && <li className="RecentEpisodeTabContent-rating"><Star aria-hidden="true" />{episode.vote_average.toFixed(1)}</li>}
                </ul>
                <p className={`RecentEpisodeTabContent-overview${episode.overview ? '' : ' RecentEpisodeTabContent-overview-empty'}`}>
                    {episode.overview || 'No description available yet.'}
                </p>
            </div>
        </Link>
    );
}

interface RecentEpisodesTabsProps {
    lastAired?: Episode;
    lastToAirSeason?: Season;
    nextToAir?: Episode;
    nextToAirSeason?: Season;
    showId: number;
  }

type TabValue = 'last' | 'next';

export default function RecentEpisodesTabs(props: RecentEpisodesTabsProps){
    const {lastAired, lastToAirSeason, nextToAir, nextToAirSeason, showId} = props;
    // Which tab the viewer picked (null until they do). Only honoured while that episode exists.
    const [picked, setPicked] = useState<TabValue | null>(null);

    if(!lastAired && !nextToAir){return null;}

    // The next episode is only worth showing first when there is something to show: an upcoming episode with no description and
    // no picture yet says nothing, so the previous episode is selected instead.
    const nextHasContent = !!nextToAir && (!!nextToAir.overview || !!nextToAir.still_path);
    const defaultTab: TabValue = nextHasContent || !lastAired ? 'next' : 'last';
    const pickedAvailable = picked === 'next' ? !!nextToAir : picked === 'last' ? !!lastAired : false;
    const activeTab: TabValue = pickedAvailable && picked ? picked : defaultTab;
    const lastContent = !!lastAired && <RecentEpisodeTabContent episode={lastAired} seasonName={lastToAirSeason?.name} seasonNumber={lastToAirSeason?.season_number} showId={showId} />;
    const nextContent = !!nextToAir && <RecentEpisodeTabContent episode={nextToAir} isUpcoming seasonName={nextToAirSeason?.name} seasonNumber={nextToAirSeason?.season_number} showId={showId} />;

    // Only one of them exists: no tabs to choose between, just a heading
    if (!lastAired || !nextToAir) {
        return (
            <ContentContainer className='RecentEpisodesTabs-cont'>
                <ContextContainerText_H2>{lastAired ? 'Previous episode' : 'Next episode'}</ContextContainerText_H2>
                {lastContent || nextContent}
            </ContentContainer>
        );
    }

    return (
        <ContentContainer className='RecentEpisodesTabs-cont'>
            <Tabs value={activeTab} onValueChange={(value) => setPicked(value as TabValue)}>
                <TabsList className="RecentEpisodesTabs-triggers" aria-label="Latest episodes">
                    <TabsTrigger className="RecentEpisodesTabs-trigger" value="next" tabIndex={0}>Next episode</TabsTrigger>
                    <TabsTrigger className="RecentEpisodesTabs-trigger" value="last" tabIndex={0}>Previous episode</TabsTrigger>
                </TabsList>

                <TabsContent value="last">{lastContent}</TabsContent>
                <TabsContent value="next">{nextContent}</TabsContent>
            </Tabs>
        </ContentContainer>
    );
}
