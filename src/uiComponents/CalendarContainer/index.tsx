import { useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { CalendarDays, FlaskConical, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import useTheMovieDB from '@/hooks/useTheMovieDB';
import { useI18n } from '@/i18n';
import { CALENDAR_DAYS, toIsoDate, upcomingEpisode, watchedShowInfo, type UpcomingEpisode, type WatchedShowInfo } from '@/utils/calendar';
import { useCalendarView } from '@/utils/calendarView';
import { useWatchlist } from '@/hooks/useWatchlist';
import { toggleSettingsDialog } from '@/utils/actionsHander';
import type { WatchlistShow } from '@/utils/watchlist';
import { LoadFailedNotice } from '../LoadFailedNotice';
import { CalendarGrid } from './CalendarGrid';
import { UpcomingList } from './UpcomingList';
import { WatchlistCards } from './WatchlistCards';
import './styles.scss';

interface Loaded { key: string; episodes: UpcomingEpisode[]; infos: Record<number, WatchedShowInfo>; failed: number }
type ShowInfo = Parameters<typeof upcomingEpisode>[0];

/**
 * The watchlist and "Upcoming episodes": the next episode of each show on the watchlist, when it airs in the next two weeks, as a list by
 * day or on a calendar, and the shows themselves as cards that can be taken off the list. It uses the `next_episode_to_air` of each show's
 * own page (the same request, so opened shows are already saved for offline use). TMDB gives dates, not times, so a day is all it shows.
 * The cards are drawn from the saved list alone, so they are there with no connection (without pictures and next episodes).
 */
export default function CalendarContainer() {
    const { t, formatNumber } = useI18n();
    const { shows, add, remove, isLocked, isLoading: isListLoading } = useWatchlist();
    const { view, setView } = useCalendarView();
    const [client] = useTheMovieDB();
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [removed, setRemoved] = useState<WatchlistShow | null>(null);
    const undoRef = useRef<HTMLButtonElement>(null);
    const listHeadingRef = useRef<HTMLHeadingElement>(null);
    const today = useMemo(() => toIsoDate(new Date()), []);

    // What the answer is for: the shows asked about, the site's language (names), and the retry
    const key = useMemo(() => `${shows.map((show) => show.id).join(',')}|${attempt}|${client ? 'ready' : 'waiting'}`, [shows, attempt, client]);

    useEffect(() => {
        if (!client || !shows.length) { return; }
        let cancelled = false;
        Promise.allSettled(shows.map((show) => client.tvInfo({ id: show.id }))).then((results) => {
            if (cancelled) { return; }
            const episodes: UpcomingEpisode[] = [];
            const infos: Record<number, WatchedShowInfo> = {};
            results.forEach((result, index) => {
                if (result.status !== 'fulfilled') { return; }
                const info = result.value as ShowInfo;
                infos[shows[index].id] = watchedShowInfo(info);
                const found = upcomingEpisode(info, shows[index].name);
                if (found) { episodes.push(found); }
            });
            setLoaded({ key, episodes, infos, failed: results.filter((result) => result.status === 'rejected').length });
        });
        return () => { cancelled = true; };
        // `key` stands for the shows, the client and the retry
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    // Taking a show off the list says so and offers to bring it back; focus moves to that button (the one that was pressed is gone)
    useEffect(() => { if (removed) { undoRef.current?.focus(); } }, [removed]);
    const onRemove = (show: WatchlistShow) => { remove(show.id); setRemoved(show); };
    const onUndo = () => {
        if (removed) { add(removed); }
        setRemoved(null);
        listHeadingRef.current?.focus();
    };

    const isLoading = shows.length > 0 && (!client || loaded?.key !== key);
    const isCurrent = loaded?.key === key;
    const episodes = isCurrent ? loaded.episodes : [];
    const infos = isCurrent ? loaded.infos : {};

    return (
        <div className="calendar-page">
            <Helmet><title>{t('calendar.pageTitle')}</title></Helmet>
            <h1>{t('calendar.title')}</h1>
            <p className="calendar-subtitle">{t('calendar.subtitle', { days: formatNumber(CALENDAR_DAYS) })}</p>

            {isLocked && !isListLoading && (
                <p className="calendar-demo-note">
                    <FlaskConical aria-hidden="true" />
                    <span>{t('calendar.demoNote')}</span>
                    <Button className="h-[36px] px-4 text-[14px]" onClick={() => toggleSettingsDialog()}>{t('demo.addKey')}</Button>
                </p>
            )}

            {removed && (
                <p className="calendar-undo" role="status">
                    <span>{t('calendar.removed', { name: removed.name || String(removed.id) })}</span>
                    <button type="button" ref={undoRef} onClick={onUndo}>{t('calendar.undo')}</button>
                </p>
            )}

            {isListLoading ? (
                <p role="status" className="calendar-loading">{t('common.loading')}</p>
            ) : !shows.length ? (
                <div className="calendar-empty">
                    <CalendarDays aria-hidden="true" />
                    <h2>{t('calendar.emptyTitle')}</h2>
                    <p>{t('calendar.emptyText')}</p>
                    <Button asChild variant="outline" className="h-[40px] px-5 text-[15px]"><Link to="/">{t('calendar.browse')}</Link></Button>
                </div>
            ) : (
                <section className="calendar-upcoming" aria-labelledby="upcoming-heading">
                    <div className="calendar-upcoming-head">
                        <h2 id="upcoming-heading">{t('calendar.upcomingTitle')}</h2>
                        <div role="group" aria-label={t('calendar.view.label')} className="calendar-views">
                            <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><List aria-hidden="true" />{t('calendar.view.list')}</button>
                            <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><CalendarDays aria-hidden="true" />{t('calendar.view.grid')}</button>
                        </div>
                    </div>
                    {isLoading ? (
                        <p role="status" className="calendar-loading">{t('common.loading')}</p>
                    ) : loaded && loaded.failed === shows.length ? (
                        <LoadFailedNotice onRetry={() => setAttempt((n) => n + 1)} />
                    ) : (
                        <>
                            {!!loaded?.failed && <p className="calendar-failed" role="status">{t('calendar.someFailed', { count: loaded.failed })}</p>}
                            {episodes.length ? (
                                view === 'grid' ? <CalendarGrid episodes={episodes} today={today} /> : <UpcomingList episodes={episodes} />
                            ) : (
                                <div className="calendar-empty">
                                    <CalendarDays aria-hidden="true" />
                                    <h3>{t('calendar.nothingTitle')}</h3>
                                    <p>{t('calendar.nothingText', { days: formatNumber(CALENDAR_DAYS) })}</p>
                                </div>
                            )}
                        </>
                    )}
                </section>
            )}

            {shows.length > 0 && (
                <section className="calendar-list" aria-labelledby="watchlist-heading">
                    <h2 id="watchlist-heading" ref={listHeadingRef} tabIndex={-1}>{isLocked ? t('calendar.demoListTitle') : t('calendar.listTitle')}</h2>
                    <WatchlistCards shows={shows} infos={infos} onRemove={isLocked ? undefined : onRemove} />
                </section>
            )}
        </div>
    );
}
