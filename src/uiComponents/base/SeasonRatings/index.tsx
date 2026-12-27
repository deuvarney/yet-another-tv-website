import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import type { Episode } from '@/types/themoviedbTypes';
import ContentContainer from '../ContentContainer';
import { useI18n } from '@/i18n';
import { episodeTitle } from '@/utils/names';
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
    const { t, rich, formatRating } = useI18n();
    const rated = episodes.filter((episode) => !!episode.vote_average && (episode.vote_count === undefined || episode.vote_count > 0));
    if (rated.length < MIN_RATED_EPISODES) { return null; }

    const values = rated.map((episode) => episode.vote_average as number);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = Math.max(max - min, MIN_RANGE);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const best = rated.find((episode) => episode.vote_average === max);
    const lowest = rated.find((episode) => episode.vote_average === min);

    const label = (episode?: Episode) => episode ? `${t('episode.short', { number: episode.episode_number })} ${episodeTitle(episode.name, episode.episode_number, t)}`.trim() : '';

    return (
        <ContentContainer className="season-ratings-panel">
            <h2 className="section-title">{t('settings.ratings.title')}</h2>
            <div className="season-ratings-summary">
                <span><Star aria-hidden="true" />{rich('ratings.average', { value: formatRating(average) }, { strong: (text) => <strong>{text}</strong> })}</span>
                {!!best && <span>{rich('ratings.best', { value: formatRating(max), episode: label(best) }, { strong: (text) => <strong>{text}</strong>, em: (text) => <em>{text}</em> })}</span>}
                {!!lowest && min !== max && <span>{rich('ratings.lowest', { value: formatRating(min), episode: label(lowest) }, { strong: (text) => <strong>{text}</strong>, em: (text) => <em>{text}</em> })}</span>}
            </div>
            <ol className="season-ratings" aria-label={t('settings.ratings.title')}>
                {episodes.slice(0, MAX_CELLS).map((episode) => {
                    const value = episode.vote_average;
                    const isRated = !!value && (episode.vote_count === undefined || episode.vote_count > 0);
                    const heat = isRated ? Math.min(1, Math.max(0, ((value as number) - (max - range)) / range)) : 0;
                    return (
                        <li key={episode.id ?? episode.episode_number}>
                            <Link
                                to={`/show/${showId}/season/${seasonNumber}/episode/${episode.episode_number}`}
                                className="season-rating-cell"
                                data-state={!isRated ? 'unrated' : episode === best ? 'best' : episode === lowest ? 'lowest' : undefined}
                                data-light={isRated && heat >= 0.6 ? 'true' : undefined}
                                style={isRated ? { '--t': heat } as React.CSSProperties : undefined}
                                title={isRated ? t('ratings.cellTitle', { episode: label(episode), value: formatRating(value as number) }) : t('ratings.cellTitleUnrated', { episode: label(episode) })}
                            >
                                <span className="season-rating-ep">{t('episode.short', { number: episode.episode_number })}</span>
                                <span className="season-rating-value">{isRated ? formatRating(value as number) : '–'}</span>
                                <span className="sr-only">{isRated ? t('ratings.cellSr', { episode: label(episode), value: formatRating(value as number) }) : t('ratings.cellSrUnrated', { episode: label(episode) })}</span>
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </ContentContainer>
    );
}
