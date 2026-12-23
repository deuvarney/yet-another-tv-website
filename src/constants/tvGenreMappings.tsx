import type { I18n, MessageKey } from '@/i18n';

/** TMDB's TV genre ids and the message holding each one's name */
export const genreMessageKeys: Record<string, MessageKey> = {
    "10759": "genre.actionAdventure",
    "16": "genre.animation",
    "35": "genre.comedy",
    "80": "genre.crime",
    "99": "genre.documentary",
    "18": "genre.drama",
    "10751": "genre.family",
    "10762": "genre.kids",
    "9648": "genre.mystery",
    "10763": "genre.news",
    "10764": "genre.reality",
    "10765": "genre.sciFiFantasy",
    "10766": "genre.soap",
    "10767": "genre.talk",
    "10768": "genre.warPolitics",
    "37": "genre.western",
};

/** The genre's name in the current language, or undefined for a genre id we do not know */
export function genreName(id: string | number, t: I18n['t']): string | undefined {
    const key = genreMessageKeys[String(id)];
    return key ? t(key) : undefined;
}
