import { describe, expect, it } from 'vitest';
import { translated } from './demoTranslations';

describe('translated', () => {
    const translations = { 7: { name: 'Die Nachtschicht', overview: 'Eine Bäckerei bei Nacht.' }, 8: { name: '', overview: 'Nur Text' } };

    it('puts the translated text over the English, keeping every other field', () => {
        expect(translated({ id: 7, name: 'Night Shift', overview: 'A bakery at night.', vote_average: 8.1 }, translations))
            .toEqual({ id: 7, name: 'Die Nachtschicht', overview: 'Eine Bäckerei bei Nacht.', vote_average: 8.1 });
    });

    it('never replaces English text with a blank translation', () => {
        expect(translated({ id: 8, name: 'Moonlit', overview: 'English' }, translations)).toEqual({ id: 8, name: 'Moonlit', overview: 'Nur Text' });
    });

    it('returns a show with no translation as it is', () => {
        const show = { id: 9, name: 'Untranslated' };
        expect(translated(show, translations)).toBe(show);
    });
});
