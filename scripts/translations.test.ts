import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain .mjs script, shared with scripts/buildDemoData.mjs
import { LOCALE_MATCH, pickTranslation } from './translations.mjs';
import { LOCALES } from '../src/i18n/locales';

const entry = (iso_639_1: string, iso_3166_1: string, data: Record<string, string>) => ({ iso_639_1, iso_3166_1, data });

describe('pickTranslation', () => {
    it('has a match for every language of the site but English', () => {
        expect(Object.keys(LOCALE_MATCH).sort()).toEqual(LOCALES.map((locale) => locale.code).filter((code) => code !== 'en').sort());
    });

    it('takes the preferred region, and fills a blank field from the next one of the language', () => {
        const translations = [
            entry('de', 'AT', { name: 'Nachtschicht AT', overview: 'Österreichischer Text', tagline: 'Spät offen' }),
            entry('de', 'DE', { name: 'Die Nachtschicht', overview: '', tagline: '' }),
        ];
        expect(pickTranslation(translations, 'de')).toEqual({ name: 'Die Nachtschicht', overview: 'Österreichischer Text', tagline: 'Spät offen' });
    });

    it('does not use European Portuguese for Brazilian, nor Traditional Chinese for Simplified', () => {
        expect(pickTranslation([entry('pt', 'PT', { name: 'Turno da Noite', overview: 'Texto' })], 'pt-BR')).toBeNull();
        expect(pickTranslation([entry('pt', 'BR', { name: 'Turno da Noite', overview: 'Texto' })], 'pt-BR')).toEqual({ name: 'Turno da Noite', overview: 'Texto' });
        expect(pickTranslation([entry('zh', 'TW', { name: '夜班', overview: '繁體' })], 'zh-Hans')).toBeNull();
        expect(pickTranslation([entry('zh', 'CN', { name: '夜班', overview: '简体' })], 'zh-Hans')).toEqual({ name: '夜班', overview: '简体' });
    });

    it('accepts another region where the languages are close enough (Spanish from Mexico)', () => {
        expect(pickTranslation([entry('es', 'MX', { name: 'Turno nocturno', overview: 'Texto' })], 'es')).toMatchObject({ name: 'Turno nocturno' });
    });

    it('drops what is blank or the same as the English, and gives null when nothing is left', () => {
        const translations = [entry('fr', 'FR', { name: 'Same Name', overview: 'Un texte', tagline: '   ' })];
        expect(pickTranslation(translations, 'fr', { name: 'Same Name' })).toEqual({ overview: 'Un texte' });
        expect(pickTranslation([entry('fr', 'FR', { name: 'Same Name', overview: '' })], 'fr', { name: 'Same Name' })).toBeNull();
    });

    it('copes with a show that has no translations, and with a language it does not know', () => {
        expect(pickTranslation(undefined, 'de')).toBeNull();
        expect(pickTranslation([], 'de')).toBeNull();
        expect(pickTranslation([entry('de', 'DE', { name: 'x' })], 'xx')).toBeNull();
    });
});
