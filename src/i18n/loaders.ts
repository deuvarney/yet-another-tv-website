import type { LocaleCode } from './locales';

export type Messages = Record<string, string>;

/** Every language except English (which is part of the app) is its own file, fetched the first time the language is used */
export const loaders: Record<Exclude<LocaleCode, 'en'>, () => Promise<{ default: Messages }>> = {
    'zh-Hans': () => import('./messages/zh-Hans.json'),
    hi: () => import('./messages/hi.json'),
    es: () => import('./messages/es.json'),
    ar: () => import('./messages/ar.json'),
    'pt-BR': () => import('./messages/pt-BR.json'),
    fr: () => import('./messages/fr.json'),
    ja: () => import('./messages/ja.json'),
    de: () => import('./messages/de.json'),
};
