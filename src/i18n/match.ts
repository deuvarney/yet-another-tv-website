import { DEFAULT_LOCALE, LOCALE_CODES, type LocaleCode } from './locales';

function parse(tag: string): Intl.Locale | null {
    try { return new Intl.Locale(tag); } catch { return null; }
}

/**
 * Picks the site language from what the browser asks for (navigator.languages: most wanted first).
 * For each wanted language in turn: an exact match ("pt-BR"), else the same language whatever the region ("es-MX" and
 * "es-419" get Spanish, "pt-PT" gets Brazilian Portuguese, "zh-TW" gets the Simplified Chinese we have, since there is no
 * Traditional one). A language we do not have is skipped in favour of the next one the person listed; English if none match.
 */
export function matchLocale(requested: readonly string[]): LocaleCode {
    for (const tag of requested) {
        const wanted = parse(tag);
        if (!wanted) { continue; }
        const exact = LOCALE_CODES.find((code) => code.toLowerCase() === tag.toLowerCase());
        if (exact) { return exact; }
        const sameLanguage = LOCALE_CODES.find((code) => parse(code)?.language === wanted.language);
        if (sameLanguage) { return sameLanguage; }
    }
    return DEFAULT_LOCALE;
}

/**
 * The tag dates and numbers are formatted with. Usually the site language, but when the browser asked for a region of that
 * language ("en-GB", "es-AR") its conventions win, so a British visitor still sees "15 Dec" and not "Dec 15".
 */
export function formatLocaleFor(active: LocaleCode, requested: readonly string[]): string {
    const language = parse(active)?.language;
    for (const tag of requested) {
        const wanted = parse(tag);
        if (wanted && wanted.language === language) { return wanted.toString(); }
    }
    return active;
}
