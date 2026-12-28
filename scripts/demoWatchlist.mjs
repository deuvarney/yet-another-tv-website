// Which shows the demo's example watchlist holds (written to the snapshot as watchlist.json by scripts/buildDemoData.mjs).
// A pure function, so it is unit tested (scripts/demoWatchlist.test.ts) and the build script only calls it.
// The snapshot's cache key hashes scripts/buildDemoData.mjs only (scripts/demoCacheKey.mjs): after changing this file, change that one too, or the old snapshot is reused until the week turns.

/** An episode this many days from the snapshot's day still counts as coming up: the snapshot is up to a week old when it is seen, and the calendar looks two weeks ahead */
export const UPCOMING_DAYS = 21;
/** Shows that have an episode coming up, at most */
export const MAX_UPCOMING = 6;
/** The list is filled with popular shows up to this many, when few have an episode coming up (a quiet week) */
export const MIN_SHOWS = 4;

const dayNumber = (isoDate) => Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);

/**
 * @param candidates the shows that have a detail page in the snapshot, in priority order (most popular first):
 *   `{ id, name, next }` where `next` is the air date ("YYYY-MM-DD") of `next_episode_to_air`, if any
 * @param today the snapshot's day, "YYYY-MM-DD"
 * @returns `[{ id, name }]`: shows with an episode in the next UPCOMING_DAYS (soonest first, at most MAX_UPCOMING), then popular shows to reach MIN_SHOWS
 */
export function pickDemoWatchlist(candidates, today) {
    const start = dayNumber(today);
    const withEpisode = candidates
        .filter((show) => show.next && /^\d{4}-\d{2}-\d{2}$/.test(show.next))
        .map((show) => ({ show, days: dayNumber(show.next) - start }))
        .filter(({ days }) => days >= 0 && days <= UPCOMING_DAYS)
        // Soonest first; the sort is stable, so shows on the same day stay in popularity order
        .sort((a, b) => a.days - b.days)
        .slice(0, MAX_UPCOMING)
        .map(({ show }) => show);
    const chosen = new Set(withEpisode.map((show) => show.id));
    const filler = candidates.filter((show) => !chosen.has(show.id)).slice(0, Math.max(0, MIN_SHOWS - withEpisode.length));
    return [...withEpisode, ...filler].map(({ id, name }) => ({ id, name }));
}
