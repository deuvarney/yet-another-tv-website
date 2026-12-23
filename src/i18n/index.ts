import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import en from './messages/en.json';
import { loaders, type Messages } from './loaders';
import { DEFAULT_LOCALE, isLocaleCode, localeInfo, type LocaleCode } from './locales';
import { formatLocaleFor, matchLocale } from './match';
import { formatMessage, formatNumber as formatNumberFor, formatParts, type Params } from './message';
import { richNodes, type Tags } from './rich';

export type MessageKey = keyof typeof en;
export { LOCALES, type LocaleCode } from './locales';
export type { Params } from './message';
export type { Tags } from './rich';

/** Same style as the other settings (src/uiComponents/AppContainer/actionCreators.ts). Absent: follow the browser's language. */
export const LANGUAGE_STORAGE_KEY = 'language';

interface State {
    locale: LocaleCode;
    /** What dates and numbers are formatted with: the language, plus the region the browser asked for ("en-GB") */
    formatLocale: string;
    messages: Messages;
}

const english: Messages = en;
let state: State = { locale: DEFAULT_LOCALE, formatLocale: 'en', messages: english };
const listeners = new Set<() => void>();
const loaded = new Map<LocaleCode, Messages>([[DEFAULT_LOCALE, english]]);

function browserLanguages(): readonly string[] {
    return typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language].filter(Boolean);
}

export function savedLocale(): LocaleCode | null {
    try {
        const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
        return isLocaleCode(saved) ? saved : null;
    } catch { return null; }
}

/** The visitor's saved choice, else the best match for the browser's languages */
export function preferredLocale(): LocaleCode {
    return savedLocale() ?? matchLocale(browserLanguages());
}

async function messagesFor(locale: LocaleCode): Promise<Messages> {
    const known = loaded.get(locale);
    if (known) { return known; }
    if (locale === DEFAULT_LOCALE) { return english; }
    const messages = (await loaders[locale as Exclude<LocaleCode, 'en'>]()).default;
    loaded.set(locale, messages);
    return messages;
}

function apply(locale: LocaleCode, messages: Messages) {
    state = { locale, formatLocale: formatLocaleFor(locale, browserLanguages()), messages };
    if (typeof document !== 'undefined') {
        document.documentElement.lang = locale;
        document.documentElement.dir = localeInfo(locale).dir;
    }
    listeners.forEach((listener) => listener());
}

let latestRequest = 0;

/**
 * Switches the site's language. Waits for the language's messages to arrive before changing anything, so the page never shows
 * half of one language. A visitor's own choice is remembered (`remember`); following the browser is not saved.
 * Rejects (and changes nothing) when the language file can't be loaded, e.g. offline and not saved yet.
 */
export async function setLocale(locale: LocaleCode, remember = true): Promise<void> {
    const request = ++latestRequest;
    const messages = await messagesFor(locale);
    if (request !== latestRequest) { return; } // a newer choice has overtaken this one
    apply(locale, messages);
    if (remember) { try { localStorage.setItem(LANGUAGE_STORAGE_KEY, locale); } catch { /* storage unavailable: lasts for this visit */ } }
}

/** Back to following the browser's language */
export async function followBrowserLanguage(): Promise<void> {
    try { localStorage.removeItem(LANGUAGE_STORAGE_KEY); } catch { /* ignore */ }
    await setLocale(matchLocale(browserLanguages()), false);
}

/** Whether the language was chosen by the visitor (as opposed to detected) */
export function hasChosenLocale(): boolean {
    return savedLocale() !== null;
}

/**
 * Called once before the first render: picks the language and has its messages ready, so the first paint is already in it.
 * (English is bundled, so for most visitors this finishes at once.) Falls back to English if the language can't be loaded.
 */
export async function initI18n(): Promise<void> {
    try { await setLocale(preferredLocale(), false); } catch { await setLocale(DEFAULT_LOCALE, false); }
    // Following the browser: follow it when it changes its mind, too
    window.addEventListener('languagechange', () => {
        if (!hasChosenLocale()) { setLocale(matchLocale(browserLanguages()), false).catch(() => undefined); }
    });
}

function lookup(key: string): string {
    return state.messages[key] ?? english[key as MessageKey] ?? key;
}

/** The message for `key` in the current language, for code that is not a component (components use useI18n so they redraw on a change) */
export function translate(key: MessageKey, params?: Params): string {
    return formatMessage(lookup(key), params, state.formatLocale);
}

export function currentLocale(): LocaleCode { return state.locale; }
/** The tag for Intl formatting of dates and numbers (see formatLocaleFor) */
export function formatLocale(): string { return state.formatLocale; }
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string { return formatNumberFor(value, state.formatLocale, options); }

const ONE_DECIMAL: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
const getState = () => state;

export interface I18n {
    locale: LocaleCode;
    dir: 'ltr' | 'rtl';
    /** The tag dates and numbers are formatted with (the language, plus the region the browser asked for) */
    formatLocale: string;
    t: (key: MessageKey, params?: Params) => string;
    /** For messages with <tags>: `rich('tos.link', {}, { link: (text) => <Link to="/tos">{text}</Link> })` */
    rich: (key: MessageKey, params: Params, tags: Tags) => ReactNode;
    formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
    /** A rating out of 10 with one decimal: 8.5 */
    formatRating: (value: number) => string;
}

/** The translations for a component. Redraws it when the language changes. */
export function useI18n(): I18n {
    const current = useSyncExternalStore(subscribe, getState);
    return useMemo<I18n>(() => ({
        locale: current.locale,
        dir: localeInfo(current.locale).dir,
        formatLocale: current.formatLocale,
        t: (key, params) => formatMessage(current.messages[key] ?? english[key] ?? key, params, current.formatLocale),
        rich: (key, params, tags) => richNodes(formatParts(current.messages[key] ?? english[key] ?? key, params, current.formatLocale), tags),
        formatNumber: (value, options) => formatNumberFor(value, current.formatLocale, options),
        formatRating: (value) => formatNumberFor(value, current.formatLocale, ONE_DECIMAL),
    }), [current]);
}
