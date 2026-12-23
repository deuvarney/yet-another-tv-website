import { describe, expect, it } from 'vitest';
import { isCalmMotion, parseCalmModeSetting } from './calmMotion';

describe('calm mode', () => {
    it('follows the device until the visitor chooses', () => {
        expect(isCalmMotion('auto', true)).toBe(true);
        expect(isCalmMotion('auto', false)).toBe(false);
    });
    it('lets the visitor override the device either way', () => {
        expect(isCalmMotion('on', false)).toBe(true);
        expect(isCalmMotion('off', true)).toBe(false);
    });
    it('reads what was saved', () => {
        expect(parseCalmModeSetting('1')).toBe('on');
        expect(parseCalmModeSetting('0')).toBe('off');
        expect(parseCalmModeSetting(null)).toBe('auto');
        expect(parseCalmModeSetting('garbage')).toBe('auto');
    });
});
