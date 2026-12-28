import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { calendarWeeks, fromIsoDate, weekStartsOn, type UpcomingEpisode } from '@/utils/calendar';
import { episodeTitle } from '@/utils/names';
import ImageLoader from '../base/ImageLoader';
import { PlaceholderPosterImageSVG } from '../base/PlaceHolderImageSVG';
import './styles.scss';

interface CalendarGridProps {
    episodes: UpcomingEpisode[];
    /** "YYYY-MM-DD" of today: the grid runs from its week to the end of the calendar's window */
    today: string;
}

/**
 * The upcoming episodes on a calendar: weeks as rows, a poster on the day each episode airs. Days with nothing are quiet and hidden
 * from screen readers (the days that have episodes are named in full, so the list reads like the list view). In a narrow space the
 * show names fold away and the posters stay (the name is still the link's text, and its tooltip).
 */
export function CalendarGrid({ episodes, today }: CalendarGridProps) {
    const { t, formatLocale } = useI18n();
    const weeks = calendarWeeks(today, weekStartsOn(formatLocale));
    const byDate = new Map<string, UpcomingEpisode[]>();
    for (const episode of episodes) { byDate.set(episode.airDate, [...(byDate.get(episode.airDate) ?? []), episode]); }
    const format = (isoDate: string, options: Intl.DateTimeFormatOptions) => fromIsoDate(isoDate).toLocaleDateString(formatLocale, options);

    return (
        <div className="calendar-grid-wrap">
            <div className="calendar-weekdays" aria-hidden="true">
                {weeks[0].map((cell) => <span key={cell.date}>{format(cell.date, { weekday: 'short' })}</span>)}
            </div>
            <ol className="calendar-grid" aria-label={t('calendar.gridLabel')}>
                {weeks.flat().map((cell) => {
                    const list = [...(byDate.get(cell.date) ?? [])].sort((a, b) => a.showName.localeCompare(b.showName));
                    return (
                        <li key={cell.date} className="calendar-cell" data-today={cell.isToday || undefined} data-outside={cell.isOutside || undefined}
                            aria-hidden={list.length ? undefined : true}>
                            <span className="calendar-cell-date">
                                <span aria-hidden="true">{cell.startsMonth ? format(cell.date, { month: 'short', day: 'numeric' }) : cell.day}</span>
                                <span className="sr-only">{format(cell.date, { weekday: 'long', month: 'long', day: 'numeric' })}{cell.isToday ? `, ${t('calendar.todayNote')}` : ''}</span>
                            </span>
                            {list.length > 0 && (
                                <ul>
                                    {list.map((episode) => {
                                        const chip = t('episode.chip', { season: episode.seasonNumber, episode: episode.episodeNumber });
                                        const label = `${episode.showName}, ${chip} · ${episodeTitle(episode.episodeName, episode.episodeNumber, t)}`;
                                        return (
                                            <li key={`${episode.showId}-${episode.episodeNumber}`}>
                                                <Link className="calendar-chip" to={`/show/${episode.showId}/season/${episode.seasonNumber}/episode/${episode.episodeNumber}`} title={label}>
                                                    <span className="calendar-chip-poster" aria-hidden="true">
                                                        {episode.posterPath
                                                            ? <ImageLoader src={`https://image.tmdb.org/t/p/w185${episode.posterPath}`} alt="" aspectRatio="2/3" placeholderComp={<PlaceholderPosterImageSVG />} fallbackComp={<PlaceholderPosterImageSVG />} />
                                                            : <PlaceholderPosterImageSVG />}
                                                    </span>
                                                    <span className="calendar-chip-text">
                                                        <strong>{episode.showName}</strong>
                                                        <span>{chip}</span>
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
