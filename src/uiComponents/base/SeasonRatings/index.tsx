import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import type { Episode } from '@/types/themoviedbTypes';
import ContentContainer from '../ContentContainer';
import './styles.scss';

interface SeasonRatingsProps {
    episodes: Episode[];
    showId: number | string;
    seasonNumber: number;
}

const MIN_RATED_EPISODES = 3;
const MAX_CELLS = 120;
// Ratings in a season are usually close together (8.1 to 9.0), so the colours stretch over the season's own range
const MIN_RANGE = 1.2;

/** One cell per episode, coloured by rating: the shape of a season at a glance (the best and worst episodes stand out) */
export default function SeasonRatings(props: SeasonRatingsProps) {
    const { episodes, showId, seasonNumber } = props;
    const rated = episodes.filter((episode) => !!episode.vote_average && (episode.vote_count === undefined || episode.vote_count > 0));
    if (rated.length < MIN_RATED_EPISODES) { return null; }

    const values = rated.map((episode) => episode.vote_average as number);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = Math.max(max - min, MIN_RANGE);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const best = rated.find((episode) => episode.vote_average === max);
    const lowest = rated.find((episode) => episode.vote_average === min);

    const label = (episode?: Episode) => episode ? `E${episode.episode_number} ${episode.name ?? ''}`.trim() : '';

    return (
        <ContentContainer className="season-ratings-panel">
            <h2 className="section-title">Episode ratings</h2>
            <div className="season-ratings-summary">
                <span><Star aria-hidden="true" />Average <strong>{average.toFixed(1)}</strong></span>
                {!!best && <span>Best <strong>{max.toFixed(1)}</strong> <em>{label(best)}</em></span>}
                {!!lowest && min !== max && <span>Lowest <strong>{min.toFixed(1)}</strong> <em>{label(lowest)}</em></span>}
            </div>
            <ol className="season-ratings" aria-label="Episode ratings">
                {episodes.slice(0, MAX_CELLS).map((episode) => {
                    const value = episode.vote_average;
                    const isRated = !!value && (episode.vote_count === undefined || episode.vote_count > 0);
                    const t = isRated ? Math.min(1, Math.max(0, ((value as number) - (max - range)) / range)) : 0;
                    return (
                        <li key={episode.id ?? episode.episode_number}>
                            <Link
                                to={`/show/${showId}/season/${seasonNumber}/episode/${episode.episode_number}`}
                                className="season-rating-cell"
                                data-state={!isRated ? 'unrated' : episode === best ? 'best' : episode === lowest ? 'lowest' : undefined}
                                data-light={isRated && t >= 0.6 ? 'true' : undefined}
                                style={isRated ? { '--t': t } as React.CSSProperties : undefined}
                                title={`${label(episode)}${isRated ? `: ${(value as number).toFixed(1)}` : ': not rated yet'}`}
                            >
                                <span className="season-rating-ep">E{episode.episode_number}</span>
                                <span className="season-rating-value">{isRated ? (value as number).toFixed(1) : '–'}</span>
                                <span className="sr-only">{label(episode)}, {isRated ? `rated ${(value as number).toFixed(1)}` : 'not rated yet'}</span>
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </ContentContainer>
    );
}
