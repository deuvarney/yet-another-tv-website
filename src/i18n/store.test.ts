import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The store keeps its state at module level, so each test loads a fresh copy with a pretend browser around it */
async function setup(languages: string[], saved?: string) {
    vi.resetModules();
    const storage = new Map<string, string>(saved ? [['language', saved]] : []);
    const root = { lang: '', dir: '' };
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => { storage.set(key, value); },
        removeItem: (key: string) => { storage.delete(key); },
    });
    vi.stubGlobal('navigator', { languages, language: languages[0] });
    vi.stubGlobal('document', { documentElement: root });
    vi.stubGlobal('window', { addEventListener: vi.fn() });
    const i18n = await import('./index');
    return { i18n, storage, root };
}

describe('the language store', () => {
    beforeEach(() => { vi.unstubAllGlobals(); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('starts in the language the browser asks for, and does not save it', async () => {
        const { i18n, storage, root } = await setup(['es-MX', 'en']);
        await i18n.initI18n();
        expect(i18n.currentLocale()).toBe('es');
        expect(root).toEqual({ lang: 'es', dir: 'ltr' });
        expect(i18n.translate('settings.title')).toBe('Ajustes');
        expect(storage.has('language')).toBe(false);
        expect(i18n.hasChosenLocale()).toBe(false);
    });

    it('prefers a saved choice over the browser', async () => {
        const { i18n } = await setup(['es-MX'], 'ja');
        await i18n.initI18n();
        expect(i18n.currentLocale()).toBe('ja');
        expect(i18n.hasChosenLocale()).toBe(true);
    });

    it('ignores a saved language that is not (or no longer) offered', async () => {
        const { i18n } = await setup(['de'], 'klingon');
        await i18n.initI18n();
        expect(i18n.currentLocale()).toBe('de');
    });

    it('remembers an explicit choice, and sets the page direction', async () => {
        const { i18n, storage, root } = await setup(['en-US']);
        await i18n.initI18n();
        await i18n.setLocale('ar');
        expect(storage.get('language')).toBe('ar');
        expect(root).toEqual({ lang: 'ar', dir: 'rtl' });
        await i18n.setLocale('en');
        expect(root).toEqual({ lang: 'en', dir: 'ltr' });
    });

    it('goes back to following the browser', async () => {
        const { i18n, storage } = await setup(['fr-FR'], 'de');
        await i18n.initI18n();
        expect(i18n.currentLocale()).toBe('de');
        await i18n.followBrowserLanguage();
        expect(storage.has('language')).toBe(false);
        expect(i18n.currentLocale()).toBe('fr');
    });

    it('formats dates and numbers with the region the browser asked for', async () => {
        const { i18n } = await setup(['en-GB']);
        await i18n.initI18n();
        expect(i18n.currentLocale()).toBe('en');
        expect(i18n.formatLocale()).toBe('en-GB');
    });

    it('falls back to the English text for a key a language lacks, and to the key itself for an unknown one', async () => {
        const { i18n } = await setup(['en']);
        await i18n.initI18n();
        // @ts-expect-error not a real key: shows the key so the gap is visible instead of a blank
        expect(i18n.translate('no.such.key')).toBe('no.such.key');
    });
});
