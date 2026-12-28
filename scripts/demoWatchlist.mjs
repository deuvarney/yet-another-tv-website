// Which shows the demo's example watchlist holds (written to the snapshot as watchlist.json by scripts/buildDemoData.mjs).
// A pure function, so it is unit tested (scripts/demoWatchlist.test.ts) and the build script only calls it.
// The snapshot's cache key hashes scripts/buildDemoData.mjs only (scripts/demoCacheKey.mjs): after changing this file, change that one too, or the old snapshot is reused until the week turns.

/** An episode this many days from the snapshot's day still counts as coming up: the snapshot is up to a week old when it is seen, and the calendar looks two weeks ahead */
export const UPCOMING_DAYS = 21;
/** Shows that have an episode coming up, at most */
export const MAX_UPCOMING = 8;
/** The list is filled with popular shows up to this many, when few have an episode coming up (a quiet week) */
export const MIN_SHOWS = 4;

const dayNumber = (isoDate) => Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);

/** `count` of the items, evenly spread from the first to the last (all of them when there are no more than `count`) */
function spread(items, count) {
    if (items.length <= count) { return items; }
    if (count <= 1) { return items.slice(0, count); }
    return Array.from({ length: count }, (_, index) => items[Math.round((index * (items.length - 1)) / (count - 1))]);
}

/**
 * @param candidates the shows that have a detail page in the snapshot, in priority order (most popular first):
 *   `{ id, name, next }` where `next` is the air date ("YYYY-MM-DD") of `next_episode_to_air`, if any
 * @param today the snapshot's day, "YYYY-MM-DD"
 * @returns `[{ id, name }]`: shows with an episode in the next UPCOMING_DAYS, soonest first, at most MAX_UPCOMING, then popular shows to reach MIN_SHOWS.
 *   The episodes are spread over different days (one show per day, the most popular of that day, days evenly spread across the window): a handful of the soonest
 *   would all land on the same one or two days, since most shows air within a day or two of each other, and the calendar would look empty.
 *   Only when there are fewer days than MAX_UPCOMING does a day get a second show, the soonest days first.
 */
export function pickDemoWatchlist(candidates, today) {
    const start = dayNumber(today);
    const byDay = new Map(); // days from today -> shows of that day, most popular first
    for (const show of candidates) {
        if (!show.next || !/^\d{4}-\d{2}-\d{2}$/.test(show.next)) { continue; }
        const days = dayNumber(show.next) - start;
        if (days < 0 || days > UPCOMING_DAYS) { continue; }
        byDay.set(days, [...(byDay.get(days) ?? []), show]);
    }
    const days = [...byDay.keys()].sort((a, b) => a - b);
    const picked = spread(days, MAX_UPCOMING).map((day) => ({ day, show: byDay.get(day)[0] }));
    // Fewer days than slots: a second show on a day, then a third, the soonest days first
    for (let round = 1; picked.length < MAX_UPCOMING; round += 1) {
        const extra = days.filter((day) => byDay.get(day).length > round).map((day) => ({ day, show: byDay.get(day)[round] }));
        if (extra.length === 0) { break; }
        picked.push(...extra.slice(0, MAX_UPCOMING - picked.length));
    }
    const withEpisode = picked.sort((a, b) => a.day - b.day).map(({ show }) => show);
    const chosen = new Set(withEpisode.map((show) => show.id));
    const filler = candidates.filter((show) => !chosen.has(show.id)).slice(0, Math.max(0, MIN_SHOWS - withEpisode.length));
    return [...withEpisode, ...filler].map(({ id, name }) => ({ id, name }));
}
