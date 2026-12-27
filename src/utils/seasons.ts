/** The few fields of a season and of `next_episode_to_air` that decide where a season is in its run */
interface SeasonDates {
    air_date?: string | null;
    season_number?: number;
}

export type SeasonState = 'airing' | 'upcoming';

/**
 * Where a season is in its run, from data the show request already carries:
 * 'upcoming' = it has not started (including seasons with no date yet), 'airing' = it has started and is the one
 * `next_episode_to_air` belongs to, nothing = it is over (or on a break).
 */
export function seasonState(season: SeasonDates, nextToAir: { season_number?: number } | null | undefined, now: number): SeasonState | undefined {
    const hasAired = !!season.air_date && new Date(season.air_date).getTime() < now;
    if (!hasAired) { return 'upcoming'; }
    return nextToAir?.season_number === season.season_number ? 'airing' : undefined;
}

interface SeasonMetaFields extends SeasonDates {
    episode_count?: number;
    vote_average?: number;
}

/** "10 episodes · 2021 · ★ 8.1": what the season lists show under a season's name */
export function seasonMeta(season: SeasonMetaFields, t: (key: 'season.episodeCount', params: { count: number }) => string, formatRating: (value: number) => string) {
    return [season.episode_count ? t('season.episodeCount', { count: season.episode_count }) : '', season.air_date?.slice(0, 4), season.vote_average ? `★ ${formatRating(season.vote_average)}` : ''].filter(Boolean).join(' · ');
}
