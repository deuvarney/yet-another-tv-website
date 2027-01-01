import { describe, expect, it } from 'vitest';
import { shouldShowWhatsNew } from './whatsNew';

const base = { lastSeen: '', current: '1.0.0', hasEntry: true, usedBefore: false };

describe('shouldShowWhatsNew', () => {
    it('does not greet a first visit (nothing saved, nothing seen)', () => {
        expect(shouldShowWhatsNew(base)).toBe(false);
    });

    it('shows the first release to someone who had already saved things here', () => {
        expect(shouldShowWhatsNew({ ...base, usedBefore: true })).toBe(true);
    });

    it('shows a new version to someone who saw an earlier one', () => {
        expect(shouldShowWhatsNew({ ...base, lastSeen: '0.9.0' })).toBe(true);
    });

    it('shows a version only once', () => {
        expect(shouldShowWhatsNew({ ...base, lastSeen: '1.0.0', usedBefore: true })).toBe(false);
    });

    it('stays quiet for a version with nothing to say', () => {
        expect(shouldShowWhatsNew({ ...base, lastSeen: '0.9.0', usedBefore: true, hasEntry: false })).toBe(false);
    });
});
