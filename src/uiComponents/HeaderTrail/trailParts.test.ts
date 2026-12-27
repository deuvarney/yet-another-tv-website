import { describe, expect, it } from 'vitest';
import en from '@/i18n/messages/en.json';
import type { MessageKey } from '@/i18n';
import { trailParts } from './trailParts';

const messages = en as Record<string, string>;
// English with {placeholders} filled in
const t = (key: MessageKey, params: Record<string, string | number> = {}) =>
    (messages[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? ''));
// A language that is not English, to prove the generic names go through the messages
const german = (key: MessageKey, params: Record<string, string | number> = {}) =>
    ({ 'season.number': 'Staffel {number}', 'episode.number': 'Folge {number}', 'trail.show': 'Serie' } as Record<string, string>)[key]
        ?.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? '')) ?? t(key, params);

describe('trailParts', () => {
    it('is just the show on a show page, and the show does not link to itself', () => {
        expect(trailParts({ showId: 9001, showName: 'The Lighthouse Keepers' }, t)).toEqual([
            { key: 'show', label: 'The Lighthouse Keepers' },
        ]);
    });

    it('adds the season, and links the show, on a season page', () => {
        expect(trailParts({ showId: 9001, showName: 'The Lighthouse Keepers', seasonNumber: 2, seasonName: 'The Storm' }, t)).toEqual([
            { key: 'show', label: 'The Lighthouse Keepers', to: '/show/9001' },
            { key: 'season', label: 'The Storm' },
        ]);
    });

    it('links the show and the season on an episode page', () => {
        expect(trailParts({ showId: '9001', showName: 'The Lighthouse Keepers', seasonNumber: 2, seasonName: 'Season 2', episodeNumber: 3, episodeName: 'Episode 3' }, t)).toEqual([
            { key: 'show', label: 'The Lighthouse Keepers', to: '/show/9001' },
            { key: 'season', label: 'Season 2', to: '/show/9001/season/2' },
            { key: 'episode', label: 'Episode 3' },
        ]);
    });

    it('shows TMDB\'s generic names in the site\'s language, and real titles as they are', () => {
        const parts = trailParts({ showId: 1, showName: 'Show', seasonNumber: 2, seasonName: 'Season 2', episodeNumber: 3, episodeName: 'Episode 3' }, german);
        expect(parts.map((part) => part.label)).toEqual(['Show', 'Staffel 2', 'Folge 3']);
        const real = trailParts({ showId: 1, showName: 'Show', seasonNumber: 2, seasonName: 'The Storm', episodeNumber: 3, episodeName: 'The Beacon' }, german);
        expect(real.map((part) => part.label)).toEqual(['Show', 'The Storm', 'The Beacon']);
    });

    it('falls back to a name for a show with none, and to numbers for unnamed seasons and episodes', () => {
        const parts = trailParts({ showId: 1, seasonNumber: 0, episodeNumber: 5 }, t);
        expect(parts.map((part) => part.label)).toEqual(['Show', 'Specials', 'Episode 5']);
    });
});
