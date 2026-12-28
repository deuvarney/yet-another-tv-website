import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import type { WatchedShowInfo } from '@/utils/calendar';
import { formatAirDate, formatCountdown } from '@/utils/formatAirDate';
import type { WatchlistShow } from '@/utils/watchlist';
import ImageLoader from '../base/ImageLoader';
import { PlaceholderPosterImageSVG } from '../base/PlaceHolderImageSVG';
import './styles.scss';

interface WatchlistCardsProps {
    shows: readonly WatchlistShow[];
    /** What is known about each show (its picture and next episode). Missing while loading or offline: the card then has the name from the list alone. */
    infos: Readonly<Record<number, WatchedShowInfo | undefined>>;
    /** Without it the list can't be changed (the demo's example list): no Remove buttons */
    onRemove?: (show: WatchlistShow) => void;
}

/** The shows on the watchlist as cards: picture, name, next episode, and a button to take it off the list */
export function WatchlistCards({ shows, infos, onRemove }: WatchlistCardsProps) {
    const { t } = useI18n();
    return (
        <ul className="watch-cards">
            {shows.map((show) => {
                const info = infos[show.id];
                const name = info?.name || show.name || String(show.id);
                const next = info?.next;
                return (
                    <li key={show.id} className="watch-card">
                        <Link className="watch-card-poster" to={`/show/${show.id}`} tabIndex={-1} aria-hidden="true">
                            {info?.posterPath
                                ? <ImageLoader src={`https://image.tmdb.org/t/p/w185${info.posterPath}`} alt="" aspectRatio="2/3" placeholderComp={<PlaceholderPosterImageSVG className="animate-pulse" />} fallbackComp={<PlaceholderPosterImageSVG />} />
                                : <PlaceholderPosterImageSVG />}
                        </Link>
                        <div className="watch-card-body">
                            <h3><Link to={`/show/${show.id}`}>{name}</Link></h3>
                            {next ? (
                                <p className="watch-card-next">
                                    {t('calendar.card.next', { episode: t('episode.chip', { season: next.seasonNumber, episode: next.episodeNumber }), when: formatAirDate(next.airDate) })}
                                    <span className="watch-card-when">{formatCountdown(next.airDate)}</span>
                                </p>
                            ) : (
                                <p className="watch-card-next watch-card-none">{t('calendar.card.none')}</p>
                            )}
                            {onRemove && (
                                <button type="button" className="watch-card-remove" onClick={() => onRemove(show)} aria-label={t('calendar.remove', { name })}>
                                    <Trash2 aria-hidden="true" />{t('calendar.card.remove')}
                                </button>
                            )}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
