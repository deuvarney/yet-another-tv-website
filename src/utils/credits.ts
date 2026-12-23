import type { AggregateCreditsResponse } from '@/modules/moviedb-promise-main/src';

/** What the people rows need to show one person */
export interface PersonCard {
    id?: number;
    name?: string;
    profile_path?: string | null;
    /** The character(s) played */
    character?: string;
    job?: string;
    /** How many episodes they are credited on */
    episodeCount?: number;
}

const toCard = (person: NonNullable<AggregateCreditsResponse['cast']>[number]): PersonCard => {
    // Someone can play several characters over a long run: show the first two
    const characters = [...new Set((person.roles || []).map((role) => role.character).filter(Boolean))] as string[];
    const extra = characters.length > 2 ? ` +${characters.length - 2}` : '';
    return {
        id: person.id,
        name: person.name,
        profile_path: person.profile_path,
        character: characters.slice(0, 2).join(' / ') + extra,
        episodeCount: person.total_episode_count,
    };
};

/** The cast in billing order: the top `featured` for the carousel, then the rest for the "full cast" list */
export function splitCast(credits: AggregateCreditsResponse, featured: number, maxTotal = 120) {
    const cards = (credits.cast || []).slice(0, maxTotal).map(toCard);
    return { featured: cards.slice(0, featured), rest: cards.slice(featured) };
}

// The crew worth a row of their own, most important first
const KEY_JOBS = ['Creator', 'Showrunner', 'Executive Producer', 'Director', 'Writer', 'Screenplay', 'Original Music Composer', 'Director of Photography'];

/** Directors, writers, producers and composers (one entry per person, under their most prominent job), busiest first */
export function keyCrew(credits: AggregateCreditsResponse, max = 12, excludeIds: number[] = []): PersonCard[] {
    const picked = new Map<number, { card: PersonCard; rank: number }>();
    for (const person of credits.crew || []) {
        if (!person.id || excludeIds.includes(person.id)) { continue; }
        for (const job of person.jobs || []) {
            const rank = KEY_JOBS.indexOf(job.job || '');
            if (rank < 0) { continue; }
            const existing = picked.get(person.id);
            const better = !existing || rank < existing.rank || (rank === existing.rank && (job.episode_count || 0) > (existing.card.episodeCount || 0));
            if (better) {
                picked.set(person.id, { rank, card: { id: person.id, name: person.name, profile_path: person.profile_path, job: job.job, episodeCount: job.episode_count } });
            }
        }
    }
    return [...picked.values()]
        .sort((a, b) => (a.card.episodeCount && b.card.episodeCount ? b.card.episodeCount - a.card.episodeCount : 0) || a.rank - b.rank)
        .slice(0, max)
        .map((entry) => entry.card);
}
