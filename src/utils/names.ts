import type { MessageKey } from '@/i18n';

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

/**
 * TMDB gives a season with no title of its own the English default "Season 3" (and season 0 "Specials"), and an episode with no title
 * "Episode 5", whatever language is asked for. Those defaults are shown in the site's language from our own messages instead.
 * Whole-string matches only: a real title that happens to contain the word, like "Season of the Witch", is never rewritten.
 */
const SEASON_DEFAULT = /^Season (\d+)$/;
const EPISODE_DEFAULT = /^Episode (\d+)$/;

/** A season's name for display. `number` is its season number, used when TMDB gave no name at all. */
export function seasonTitle(name: string | undefined | null, number: number | undefined | null, t: Translate): string {
    const trimmed = name?.trim();
    if (!trimmed) { return typeof number === 'number' ? (number === 0 ? t('season.specials') : t('season.number', { number })) : ''; }
    const generic = SEASON_DEFAULT.exec(trimmed);
    if (generic) { return t('season.number', { number: Number(generic[1]) }); }
    if (trimmed === 'Specials' && (number === 0 || number === undefined || number === null)) { return t('season.specials'); }
    return name as string;
}

/** An episode's name for display. `number` is its episode number, used when TMDB gave no name at all. */
export function episodeTitle(name: string | undefined | null, number: number | undefined | null, t: Translate): string {
    const trimmed = name?.trim();
    if (!trimmed) { return typeof number === 'number' ? t('episode.number', { number }) : ''; }
    const generic = EPISODE_DEFAULT.exec(trimmed);
    if (generic) { return t('episode.number', { number: Number(generic[1]) }); }
    return name as string;
}
