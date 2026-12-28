import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain .mjs script
import { messageStatus } from './i18nStatus.mjs';

describe('messageStatus', () => {
    const english = { 'a.one': 'One', 'a.two': 'Two', 'a.three': 'Three' };

    it('lists what a language lacks, with the English text to translate from', () => {
        expect(messageStatus(english, { de: { 'a.one': 'Eins' } }).de.missing).toEqual({ 'a.two': 'Two', 'a.three': 'Three' });
    });

    it('lists what a language has that English no longer has', () => {
        expect(messageStatus(english, { de: { ...english, 'a.old': 'Alt' } }).de).toEqual({ missing: {}, stale: ['a.old'] });
    });

    it('reports a complete language as complete', () => {
        expect(messageStatus(english, { de: english })).toEqual({ de: { missing: {}, stale: [] } });
    });
});
