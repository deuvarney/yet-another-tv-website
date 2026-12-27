/** The few fields of a season and of `next_episode_to_air` that decide where a season is in its run */
interface SeasonDates {
    air_date?: string | null;
    season_number?: number;
    vote_average?: number;
    episode_count?: number;
}

/** TMDB's season number for specials, extras and other things that are not part of a regular season */
const SPECIALS_SEASON = 0;

export type SeasonState = 'airing' | 'upcoming';

/**
 * Where a season is in its run, from data the show request already carries:
 * 'upcoming' = it has not started, 'airing' = it has started and is the one `next_episode_to_air` belongs to,
 * nothing = it is over (or on a break), or we cannot tell (no badge is better than a wrong one).
 *
 * A season has started when its `air_date` is in the past. TMDB leaves the date out of some seasons that clearly aired,
 * so with no date a rating (`vote_average` above 0) is the evidence: nobody rates a season that has not been shown.
 * `episode_count` is deliberately not evidence: announced seasons carry one too. So a season with no date and no rating
 * is 'upcoming', and one with no date but a rating is treated like a dated season that has aired (this includes a
 * season that holds the next episode: it is 'airing' only when rated, otherwise its premiere is still ahead).
 *
 * Season 0 ("Specials") is never 'upcoming': it is a shelf for extras that TMDB fills in whenever something turns up,
 * usually with no date or rating, so "Upcoming" there would say something we do not know.
 */
export function seasonState(season: SeasonDates, nextToAir: { season_number?: number } | null | undefined, now: number): SeasonState | undefined {
    const hasStarted = season.air_date ? new Date(season.air_date).getTime() < now : !!season.vote_average;
    if (!hasStarted) { return season.season_number === SPECIALS_SEASON ? undefined : 'upcoming'; }
    return nextToAir?.season_number === season.season_number ? 'airing' : undefined;
}

type SeasonMetaFields = SeasonDates;

/** "10 episodes · 2021 · ★ 8.1": what the season lists show under a season's name */
export function seasonMeta(season: SeasonMetaFields, t: (key: 'season.episodeCount', params: { count: number }) => string, formatRating: (value: number) => string) {
    return [season.episode_count ? t('season.episodeCount', { count: season.episode_count }) : '', season.air_date?.slice(0, 4), season.vote_average ? `★ ${formatRating(season.vote_average)}` : ''].filter(Boolean).join(' · ');
}
