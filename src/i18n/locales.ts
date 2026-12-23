/**
 * The languages the site is translated into. English is the source: every other language is a message file in
 * ./messages that is loaded only when someone uses it (see index.ts). To add a language: see "Translations" in the README
 * (add a row here, a loader in loaders.ts and a messages/<code>.json with every key of en.json).
 */
export interface LocaleInfo {
    /** BCP 47 tag; also the name of the message file and what <html lang> is set to */
    code: string;
    /** The language's own name for itself, so people can find theirs whatever language the site is in */
    name: string;
    dir: 'ltr' | 'rtl';
}

export const LOCALES = [
    { code: 'en', name: 'English', dir: 'ltr' },
    { code: 'zh-Hans', name: '简体中文', dir: 'ltr' },
    { code: 'hi', name: 'हिन्दी', dir: 'ltr' },
    { code: 'es', name: 'Español', dir: 'ltr' },
    { code: 'ar', name: 'العربية', dir: 'rtl' },
    { code: 'pt-BR', name: 'Português (Brasil)', dir: 'ltr' },
    { code: 'fr', name: 'Français', dir: 'ltr' },
    { code: 'ja', name: '日本語', dir: 'ltr' },
    { code: 'de', name: 'Deutsch', dir: 'ltr' },
] as const satisfies readonly LocaleInfo[];

export type LocaleCode = (typeof LOCALES)[number]['code'];

export const DEFAULT_LOCALE: LocaleCode = 'en';

export const LOCALE_CODES: readonly LocaleCode[] = LOCALES.map((locale) => locale.code);

export function isLocaleCode(value: unknown): value is LocaleCode {
    return typeof value === 'string' && (LOCALE_CODES as readonly string[]).includes(value);
}

export function localeInfo(code: LocaleCode): LocaleInfo {
    return LOCALES.find((locale) => locale.code === code) ?? LOCALES[0];
}
