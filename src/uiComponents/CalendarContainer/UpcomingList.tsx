import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { groupByDay, fromIsoDate, type UpcomingEpisode } from '@/utils/calendar';
import { formatCountdown } from '@/utils/formatAirDate';
import { episodeTitle } from '@/utils/names';
import './styles.scss';

/** The upcoming episodes as a list by day, earliest first */
export function UpcomingList({ episodes }: { episodes: UpcomingEpisode[] }) {
    const { t, formatLocale } = useI18n();
    const weekday = (isoDate: string) => fromIsoDate(isoDate).toLocaleDateString(formatLocale, { weekday: 'long', month: 'long', day: 'numeric' });
    return (
        <>
            {groupByDay(episodes).map((day) => (
                <section key={day.date} className="calendar-day" aria-labelledby={`day-${day.date}`}>
                    <h3 id={`day-${day.date}`}>{weekday(day.date)} <span>{formatCountdown(day.date)}</span></h3>
                    <ul>
                        {day.episodes.map((episode) => (
                            <li key={`${episode.showId}-${episode.seasonNumber}-${episode.episodeNumber}`}>
                                <Link to={`/show/${episode.showId}/season/${episode.seasonNumber}/episode/${episode.episodeNumber}`}>
                                    <strong>{episode.showName}</strong>
                                    <span>{t('episode.chip', { season: episode.seasonNumber, episode: episode.episodeNumber })} · {episodeTitle(episode.episodeName, episode.episodeNumber, t)}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </>
    );
}
