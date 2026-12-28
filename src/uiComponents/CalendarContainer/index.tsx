import { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { CalendarDays, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import { useI18n } from '@/i18n';
import { CALENDAR_DAYS, groupByDay, upcomingEpisode, type UpcomingEpisode } from '@/utils/calendar';
import { formatCountdown } from '@/utils/formatAirDate';
import { episodeTitle } from '@/utils/names';
import { useWatchlist } from '@/utils/watchlist';
import { LoadFailedNotice } from '../LoadFailedNotice';
import './styles.scss';

interface Loaded { key: string; episodes: UpcomingEpisode[]; failed: number }

/**
 * "Upcoming episodes": the next episode of each show on the watchlist, when it airs in the next two weeks, grouped by day. It uses the
 * `next_episode_to_air` of each show's own page (the same request, so opened shows are already saved for offline use). TMDB gives dates,
 * not times, so a day is all it shows.
 */
export default function CalendarContainer() {
    const { t, formatLocale, formatNumber } = useI18n();
    const { shows, remove } = useWatchlist();
    const [client] = useTheMovieDB();
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState<Loaded | null>(null);

    // What the answer is for: the shows asked about, the site's language (names), and the retry
    const key = useMemo(() => `${shows.map((show) => show.id).join(',')}|${attempt}|${client ? 'ready' : 'waiting'}`, [shows, attempt, client]);

    useEffect(() => {
        if (!client || !shows.length) { return; }
        let cancelled = false;
        Promise.allSettled(shows.map((show) => client.tvInfo({ id: show.id }))).then((results) => {
            if (cancelled) { return; }
            const episodes = results.flatMap((result, index) => {
                const found = result.status === 'fulfilled' ? upcomingEpisode(result.value as Parameters<typeof upcomingEpisode>[0], shows[index].name) : null;
                return found ? [found] : [];
            });
            setLoaded({ key, episodes, failed: results.filter((result) => result.status === 'rejected').length });
        });
        return () => { cancelled = true; };
        // `key` stands for the shows, the client and the retry
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const isLoading = shows.length > 0 && (!client || loaded?.key !== key);
    const days = useMemo(() => groupByDay(loaded?.key === key ? loaded.episodes : []), [loaded, key]);
    const weekday = (isoDate: string) => {
        const [year, month, day] = isoDate.split('-').map(Number);
        return new Date(year, month - 1, day).toLocaleDateString(formatLocale, { weekday: 'long', month: 'long', day: 'numeric' });
    };

    return (
        <div className="calendar-page">
            <Helmet><title>{t('calendar.pageTitle')}</title></Helmet>
            <h1>{t('calendar.title')}</h1>
            <p className="calendar-subtitle">{t('calendar.subtitle', { days: formatNumber(CALENDAR_DAYS) })}</p>

            {!shows.length ? (
                <div className="calendar-empty">
                    <CalendarDays aria-hidden="true" />
                    <h2>{t('calendar.emptyTitle')}</h2>
                    <p>{t('calendar.emptyText')}</p>
                    <Button asChild variant="outline" className="h-[40px] px-5 text-[15px]"><Link to="/">{t('calendar.browse')}</Link></Button>
                </div>
            ) : isLoading ? (
                <p role="status" className="calendar-loading">{t('common.loading')}</p>
            ) : loaded && loaded.failed === shows.length ? (
                <LoadFailedNotice onRetry={() => setAttempt((n) => n + 1)} />
            ) : (
                <>
                    {!!loaded?.failed && <p className="calendar-failed" role="status">{t('calendar.someFailed', { count: loaded.failed })}</p>}
                    {days.length ? days.map((day) => (
                        <section key={day.date} className="calendar-day" aria-labelledby={`day-${day.date}`}>
                            <h2 id={`day-${day.date}`}>{weekday(day.date)} <span>{formatCountdown(day.date)}</span></h2>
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
                    )) : (
                        <div className="calendar-empty">
                            <CalendarDays aria-hidden="true" />
                            <h2>{t('calendar.nothingTitle')}</h2>
                            <p>{t('calendar.nothingText', { days: formatNumber(CALENDAR_DAYS) })}</p>
                        </div>
                    )}
                </>
            )}

            {shows.length > 0 && (
                <section className="calendar-list" aria-labelledby="watchlist-heading">
                    <h2 id="watchlist-heading">{t('calendar.listTitle')}</h2>
                    <ul>
                        {shows.map((show) => (
                            <li key={show.id}>
                                <Link to={`/show/${show.id}`}>{show.name || String(show.id)}</Link>
                                <button type="button" onClick={() => remove(show.id)} aria-label={t('calendar.remove', { name: show.name || String(show.id) })}><X aria-hidden="true" /></button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
