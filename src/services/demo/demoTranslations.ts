import type { LocaleCode } from '@/i18n/locales';
import { fetchDemo } from './demoData';

/** What the snapshot keeps of a show's translation (`translations/<language>.json`, by show id): the text the site shows */
export interface DemoTranslation { name?: string; overview?: string; tagline?: string }
export type DemoTranslations = Record<string, DemoTranslation>;

const loaded = new Map<LocaleCode, Promise<DemoTranslations>>();

/**
 * The translations for a language of the site. English is the snapshot itself. A language with no file (an older snapshot, or one
 * the build could not get) gives none: the demo then shows English text, like the live site does where TMDB has no translation.
 */
export function loadDemoTranslations(locale: LocaleCode): Promise<DemoTranslations> {
    if (locale === 'en') { return Promise.resolve({}); }
    let pending = loaded.get(locale);
    if (!pending) {
        pending = fetchDemo<DemoTranslations>(`translations/${locale}.json`).catch(() => ({}));
        loaded.set(locale, pending);
    }
    return pending;
}

/** The item (a list entry or a show) with the translated text over the English, field by field: a blank translation never replaces English text */
export function translated<T extends { id?: number }>(item: T, translations: DemoTranslations): T {
    const translation = item.id === undefined ? undefined : translations[item.id];
    if (!translation) { return item; }
    const result: Record<string, unknown> = { ...item };
    for (const field of ['name', 'overview', 'tagline'] as const) {
        if (translation[field]) { result[field] = translation[field]; }
    }
    return result as T;
}
