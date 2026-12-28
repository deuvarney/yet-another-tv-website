import { daysUntil } from './formatAirDate';

/** How far ahead the calendar looks: today and the 13 days after it */
export const CALENDAR_DAYS = 14;

export interface UpcomingEpisode {
    showId: number;
    showName: string;
    seasonNumber: number;
    episodeNumber: number;
    episodeName?: string;
    /** "YYYY-MM-DD", as TMDB gives it (no time, no time zone) */
    airDate: string;
    posterPath?: string | null;
}

export interface ShowWithNext {
    id: number;
    name?: string;
    poster_path?: string | null;
    next_episode_to_air?: { air_date?: string | null; season_number?: number; episode_number?: number; name?: string } | null;
}

/** The next episode of a show, when it airs within the calendar's window */
export function upcomingEpisode(show: ShowWithNext, fallbackName = ''): UpcomingEpisode | null {
    const next = show.next_episode_to_air;
    const days = daysUntil(next?.air_date);
    if (!next?.air_date || days === null || days < 0 || days >= CALENDAR_DAYS) { return null; }
    if (!Number.isInteger(next.season_number) || !Number.isInteger(next.episode_number)) { return null; }
    return {
        showId: show.id, showName: show.name || fallbackName, seasonNumber: next.season_number!, episodeNumber: next.episode_number!,
        episodeName: next.name, airDate: next.air_date, posterPath: show.poster_path,
    };
}

/** Episodes grouped by day, earliest day first, and by show name within a day */
export function groupByDay(episodes: UpcomingEpisode[]): Array<{ date: string; episodes: UpcomingEpisode[] }> {
    const days = new Map<string, UpcomingEpisode[]>();
    for (const episode of episodes) { days.set(episode.airDate, [...(days.get(episode.airDate) ?? []), episode]); }
    return Array.from(days.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, list]) => ({ date, episodes: [...list].sort((a, b) => a.showName.localeCompare(b.showName)) }));
}

/** What the watchlist card of a show says: its picture and its next episode (whenever it airs, not only within the calendar's window) */
export interface WatchedShowInfo {
    /** The show's name in the site's language (the saved list holds the one it had when it was added) */
    name?: string;
    posterPath?: string | null;
    next?: { seasonNumber: number; episodeNumber: number; airDate: string; name?: string };
}

export function watchedShowInfo(show: ShowWithNext): WatchedShowInfo {
    const next = show.next_episode_to_air;
    const hasNext = !!next?.air_date && Number.isInteger(next.season_number) && Number.isInteger(next.episode_number) && (daysUntil(next.air_date) ?? -1) >= 0;
    return {
        name: show.name,
        posterPath: show.poster_path,
        next: hasNext ? { seasonNumber: next!.season_number!, episodeNumber: next!.episode_number!, airDate: next!.air_date!, name: next!.name } : undefined,
    };
}

/** "YYYY-MM-DD" of a local date (TMDB dates have no time zone, so the calendar works in local days too) */
export function toIsoDate(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A "YYYY-MM-DD" as a local date at midnight */
export function fromIsoDate(isoDate: string): Date {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
}

/** The first day of the week for a language, as the JS `getDay()` number (0 = Sunday ... 6 = Saturday). Browsers without week data: Sunday for the US, Monday elsewhere. */
export function weekStartsOn(locale: string): number {
    try {
        const intlLocale = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
        const info = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo;
        if (info) { return info.firstDay % 7; } // Intl: 1 = Monday ... 7 = Sunday
        return (intlLocale.maximize().region ?? '') === 'US' ? 0 : 1;
    } catch { return 1; }
}

export interface CalendarCell {
    date: string;
    day: number;
    isToday: boolean;
    /** Before today (the rest of this week) or after the last day the calendar looks at */
    isOutside: boolean;
    /** The first day of a month, or the first cell: these say which month they are in */
    startsMonth: boolean;
}

/** The weeks from the one holding `today` to the one holding the last day of the window, as rows of 7 days */
export function calendarWeeks(today: string, firstDay: number, days = CALENDAR_DAYS): CalendarCell[][] {
    const start = fromIsoDate(today);
    const last = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days - 1);
    const gridStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - ((start.getDay() - firstDay + 7) % 7));
    const weeks: CalendarCell[][] = [];
    for (let cursor = gridStart; cursor <= last; ) {
        const week: CalendarCell[] = [];
        for (let i = 0; i < 7; i++) {
            const iso = toIsoDate(cursor);
            week.push({
                date: iso, day: cursor.getDate(), isToday: iso === today,
                isOutside: cursor < start || cursor > last,
                startsMonth: cursor.getDate() === 1 || (weeks.length === 0 && i === 0),
            });
            cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
        }
        weeks.push(week);
    }
    return weeks;
}
