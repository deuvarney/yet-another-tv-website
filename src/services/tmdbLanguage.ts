import type { MovieDb } from '@/services/theMovieDbApi';
import type { LocaleCode } from '@/i18n/locales';

/**
 * The language TMDB is asked for, for each language of the site (TMDB's own tags: see its `configuration/primary_translations`).
 * With none given TMDB answers in English, which is what the site did for every language before.
 */
export const TMDB_LANGUAGE: Record<LocaleCode, string> = {
    'en': 'en-US',
    'zh-Hans': 'zh-CN',
    'hi': 'hi-IN',
    'es': 'es-ES',
    'ar': 'ar-SA',
    'pt-BR': 'pt-BR',
    'fr': 'fr-FR',
    'ja': 'ja-JP',
    'de': 'de-DE',
};

export const TMDB_ENGLISH = TMDB_LANGUAGE.en;

export function tmdbLanguage(locale: LocaleCode): string {
    return TMDB_LANGUAGE[locale] ?? TMDB_ENGLISH;
}

// Which language each client was made for, so the stored lists can tell their data is in another language and start over
const languages = new WeakMap<object, string>();

/** The TMDB language a client asks for (English for anything made without one) */
export function languageOf(client: object | null | undefined): string {
    return (client && languages.get(client)) || TMDB_ENGLISH;
}

/** Marks a client (or a stand-in for one, like the demo's) as answering in `language` */
export function tagLanguage<T extends object>(client: T, language: string): T {
    languages.set(client, language);
    return client;
}

type Params = Record<string, unknown>;
type Fields = { name?: string; overview?: string; tagline?: string };
type Request = (params?: unknown, config?: unknown) => Promise<unknown>;

// A request's parameters may be a bare id (`tvInfo(1399)`) or an object, or missing
const asParams = (params: unknown): Params => (params === undefined || params === null ? {} : typeof params === 'object' ? params as Params : { id: params });

/** Takes a blank (or missing) text field from the English version. TMDB does not fall back by itself: a language without a translation answers "". */
export function fillBlanks<T extends Fields>(translated: T, english: Fields | undefined, fields: (keyof Fields)[] = ['name', 'overview', 'tagline']): T {
    if (!english) { return translated; }
    const filled = { ...translated };
    for (const field of fields) {
        if (!filled[field] && english[field]) { filled[field] = english[field]; }
    }
    return filled;
}

interface SeasonLike extends Fields { episodes?: (Fields & { episode_number?: number })[] }

const fillSeason = (translated: SeasonLike, english: SeasonLike | undefined): SeasonLike => {
    if (!english) { return translated; }
    const englishEpisodes = new Map((english.episodes ?? []).map((episode) => [episode.episode_number, episode]));
    return {
        ...fillBlanks(translated, english, ['overview']),
        ...(translated.episodes && {
            episodes: translated.episodes.map((episode) => fillBlanks(episode, englishEpisodes.get(episode.episode_number), ['name', 'overview'])),
        }),
    };
};

const needsEnglish = (season: SeasonLike) => !season.overview || !!season.episodes?.some((episode) => !episode.overview);

/**
 * A view of one shared client that asks TMDB for titles and descriptions in `language`. Views share the client's request queue
 * (so the rate limit still holds across languages), and it is built per language so the pages' effects, which depend on the
 * client, run again when the language changes.
 *
 * Only what the site translates is asked for: the lists, search, the show and the season. Cast, trailers and posters are left
 * as they were: the pages only play and show the English ones.
 */
export function withContentLanguage(base: MovieDb, language: string): MovieDb {
    const view = Object.create(base) as MovieDb;
    tagLanguage(view, language);
    if (language === TMDB_ENGLISH) { return view; }

    const target = view as unknown as Record<string, Request>;
    const original = base as unknown as Record<string, Request>;
    const localized = (params: unknown): Params => ({ language, ...asParams(params) });
    const english = (params: unknown): Params => ({ ...asParams(params), language: TMDB_ENGLISH });

    // Lists and search: the language is all that changes (a blank description in a list is left blank, one request per show would be too many)
    for (const name of ['tvPopular', 'trending', 'searchTv']) {
        target[name] = (params, config) => original[name].call(base, localized(params), config);
    }

    target.tvInfo = async (params, config) => {
        const result = await original.tvInfo.call(base, localized(params), config) as Fields;
        if (result.overview) { return result; }
        return fillBlanks(result, await original.tvInfo.call(base, english(params)).catch(() => undefined) as Fields | undefined);
    };

    target.seasonInfo = async (params, config) => {
        const result = await original.seasonInfo.call(base, localized(params), config) as SeasonLike;
        if (!needsEnglish(result)) { return result; }
        return fillSeason(result, await original.seasonInfo.call(base, english(params)).catch(() => undefined) as SeasonLike | undefined);
    };

    return view;
}
