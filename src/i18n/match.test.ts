import { describe, expect, it } from 'vitest';
import { formatLocaleFor, matchLocale } from './match';

describe('matchLocale', () => {
    it('picks an exact match', () => {
        expect(matchLocale(['pt-BR'])).toBe('pt-BR');
        expect(matchLocale(['zh-Hans'])).toBe('zh-Hans');
        expect(matchLocale(['ar'])).toBe('ar');
    });
    it('is not case sensitive', () => {
        expect(matchLocale(['PT-br'])).toBe('pt-BR');
        expect(matchLocale(['ES'])).toBe('es');
    });
    it('gives any region of a language its language', () => {
        expect(matchLocale(['es-MX'])).toBe('es');
        expect(matchLocale(['es-419'])).toBe('es');
        expect(matchLocale(['fr-CA'])).toBe('fr');
        expect(matchLocale(['de-AT'])).toBe('de');
        expect(matchLocale(['ar-EG'])).toBe('ar');
        expect(matchLocale(['en-GB'])).toBe('en');
    });
    it('gives European Portuguese the Brazilian translation', () => {
        expect(matchLocale(['pt-PT'])).toBe('pt-BR');
        expect(matchLocale(['pt'])).toBe('pt-BR');
    });
    it('gives Chinese the Simplified translation, whatever the script or region', () => {
        expect(matchLocale(['zh-CN'])).toBe('zh-Hans');
        expect(matchLocale(['zh-TW'])).toBe('zh-Hans');
        expect(matchLocale(['zh-Hant-HK'])).toBe('zh-Hans');
        expect(matchLocale(['zh'])).toBe('zh-Hans');
    });
    it('skips a language we do not have in favour of the next one the person listed', () => {
        expect(matchLocale(['sv-SE', 'sv', 'de-DE'])).toBe('de');
        expect(matchLocale(['ko', 'ja'])).toBe('ja');
    });
    it('respects the order of preference', () => {
        expect(matchLocale(['fr-FR', 'en-US'])).toBe('fr');
        expect(matchLocale(['en-US', 'fr-FR'])).toBe('en');
    });
    it('falls back to English', () => {
        expect(matchLocale([])).toBe('en');
        expect(matchLocale(['ko-KR', 'sv'])).toBe('en');
        expect(matchLocale(['not a language tag!', ''])).toBe('en');
    });
});

describe('formatLocaleFor', () => {
    it('keeps the region the browser asked for, so dates and numbers follow local conventions', () => {
        expect(formatLocaleFor('en', ['en-GB'])).toBe('en-GB');
        expect(formatLocaleFor('es', ['es-AR', 'en'])).toBe('es-AR');
    });
    it('ignores regions of other languages', () => {
        expect(formatLocaleFor('es', ['en-GB', 'es-MX'])).toBe('es-MX');
        expect(formatLocaleFor('fr', ['en-GB'])).toBe('fr');
    });
    it('uses the site language when the browser said nothing useful', () => {
        expect(formatLocaleFor('de', [])).toBe('de');
        expect(formatLocaleFor('pt-BR', ['pt-PT'])).toBe('pt-PT');
    });
});
