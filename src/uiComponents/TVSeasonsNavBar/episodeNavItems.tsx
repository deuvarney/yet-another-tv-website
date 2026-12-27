import { Link } from 'react-router-dom';
import { Episode } from '@/types/themoviedbTypes';
import { TvSeasonsNavBarListItem } from '.';
import { EpisodeAirDate } from '../base/AirStatus';
import { EpisodeNumber, OverviewLabel } from './labels';
import { episodeTitle } from '@/utils/names';
import type { I18n } from '@/i18n';

export interface TVSeasonsNavBarEpisodeItemsProps {
    activeItemId: number | string;
    currentDate: number;
    epiClickFn: (episodeNumber: number) => void;
    episodes: Episode[];
    seasonNumber: number;
    showId: string;
    t: I18n['t'];
}

/** The sidebar list shared by the season overview and episode pages: Overview, then every episode with its number */
export function getTVSeasonsNavBarEpisodeItems(props: TVSeasonsNavBarEpisodeItemsProps): React.ReactNode[] {
    const { activeItemId, currentDate, epiClickFn, episodes, seasonNumber, showId, t } = props;
    const overviewItem = (
        <TvSeasonsNavBarListItem
            key={'overview'}
            className='TVSeasons-NavBar-List-Item-Overview'
            isActive={activeItemId === 'overview'}
        >
            <Link to={`/show/${showId}/season/${seasonNumber}`}>
                <div className="TVSeasons-NavBar-List-Item-Overview-Link"><OverviewLabel /></div>
            </Link>
        </TvSeasonsNavBarListItem>
    );

    const episodesList = episodes.map((episode) => (
        <TvSeasonsNavBarListItem
            key={episode.id}
            isActive={episode.id === activeItemId}>
            <Link
                to={`/show/${showId}/season/${seasonNumber}/episode/${episode.episode_number}`}
                className="season-name episode-nav-link"
                onClick={() => epiClickFn(episode.episode_number as number)}
            >
                <EpisodeNumber number={episode.episode_number as number} />
                <span className="episode-nav-text">
                    <span className="episode-nav-title">{episodeTitle(episode.name, episode.episode_number, t)}</span>
                    {episode.air_date && new Date(episode.air_date).getTime() > currentDate ?
                        <EpisodeAirDate date={episode.air_date} /> : null}
                </span>
            </Link>
        </TvSeasonsNavBarListItem>
    ));
    episodesList.unshift(overviewItem);

    return episodesList;
}
