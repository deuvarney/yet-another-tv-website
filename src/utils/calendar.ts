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
}

interface ShowWithNext {
    id: number;
    name?: string;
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
        episodeName: next.name, airDate: next.air_date,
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
