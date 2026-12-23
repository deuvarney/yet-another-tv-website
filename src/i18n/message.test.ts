import { describe, expect, it } from 'vitest';
import { describeMessage, formatMessage, formatParts, parseMessage } from './message';

describe('message format', () => {
    it('returns plain text unchanged', () => {
        expect(formatMessage('Settings')).toBe('Settings');
        expect(formatMessage('')).toBe('');
    });
    it('fills in values, formatting numbers for the language', () => {
        expect(formatMessage('Hello {name}', { name: 'Ana' })).toBe('Hello Ana');
        expect(formatMessage('{count} results', { count: 1234.5 }, 'en')).toBe('1,234.5 results');
        expect(formatMessage('{count} results', { count: 1234.5 }, 'de')).toBe('1.234,5 results');
        expect(formatMessage('{count}', { count: 12 }, 'ar-EG')).toBe('١٢');
    });
    it('leaves a value that was not given visible, and renders an undefined one as nothing', () => {
        expect(formatMessage('Hello {name}')).toBe('Hello {name}');
        expect(formatMessage('Hello {name}!', { name: undefined })).toBe('Hello !');
    });
    it('chooses plural forms by the language rules', () => {
        const source = '{count, plural, one {# season} other {# seasons}}';
        expect(formatMessage(source, { count: 1 })).toBe('1 season');
        expect(formatMessage(source, { count: 2 })).toBe('2 seasons');
        expect(formatMessage(source, { count: 0 })).toBe('0 seasons');
        expect(formatMessage(source, { count: 1000 })).toBe('1,000 seasons');
    });
    it('uses every Arabic plural form', () => {
        const source = '{count, plural, zero {z} one {o} two {t} few {f #} many {m #} other {x #}}';
        const forms = [0, 1, 2, 3, 11, 100].map((count) => formatMessage(source, { count }, 'ar-u-nu-latn'));
        expect(forms).toEqual(['z', 'o', 't', 'f 3', 'm 11', 'x 100']);
    });
    it('uses one form for languages without plurals', () => {
        const source = '{count, plural, other {#話}}';
        expect(formatMessage(source, { count: 1 }, 'ja')).toBe('1話');
        expect(formatMessage(source, { count: 5 }, 'ja')).toBe('5話');
    });
    it('lets an exact =n branch win', () => {
        expect(formatMessage('{n, plural, =0 {none} one {one} other {many}}', { n: 0 })).toBe('none');
    });
    it('lets plurals sit inside a sentence with other values', () => {
        expect(formatMessage('Show {count} more {count, plural, one {video} other {videos}}', { count: 3 })).toBe('Show 3 more videos');
    });
    it('reports tags as markers around their text', () => {
        expect(formatParts('Read the <link>policy</link> now', {}, 'en')).toEqual(['Read the ', { tag: 'open', name: 'link' }, 'policy', { tag: 'close', name: 'link' }, ' now']);
        expect(formatMessage('Read the <link>policy</link> now')).toBe('Read the policy now');
    });
    it('rejects broken messages instead of showing them half-formed', () => {
        expect(() => parseMessage('{count')).toThrow();
        expect(() => parseMessage('{count, plural, one {x}}')).toThrow(/other/);
        expect(() => parseMessage('{count, select, a {x} other {y}}')).toThrow();
    });
    it('describes what a message needs, for checking translations', () => {
        expect(describeMessage('Hi {name}, <b>{n, plural, one {# x} other {# y}}</b>')).toEqual({
            values: ['n', 'name'], tags: ['b'], plurals: { n: ['one', 'other'] },
        });
    });
});
