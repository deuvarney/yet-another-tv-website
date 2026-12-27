import { describe, expect, it } from 'vitest';
import { episodeTitle, seasonTitle } from './names';

// A stand-in for the translator: shows which message and number were used
const t = (key: string, params?: Record<string, string | number>) => `${key}${params ? `:${params.number}` : ''}`;

describe('seasonTitle', () => {
    it('shows TMDB\'s English default "Season N" in the site\'s language', () => {
        expect(seasonTitle('Season 3', 3, t)).toBe('season.number:3');
        expect(seasonTitle('Season 12', 12, t)).toBe('season.number:12');
    });

    it('shows "Specials" (season 0) in the site\'s language', () => {
        expect(seasonTitle('Specials', 0, t)).toBe('season.specials');
        expect(seasonTitle('Specials', undefined, t)).toBe('season.specials');
    });

    it('keeps a real title, even one that contains the words', () => {
        expect(seasonTitle('Season of the Witch', 2, t)).toBe('Season of the Witch');
        expect(seasonTitle('The Final Season', 5, t)).toBe('The Final Season');
        expect(seasonTitle('Season 3: Redemption', 3, t)).toBe('Season 3: Redemption');
        expect(seasonTitle('Specials', 4, t)).toBe('Specials'); // a season 4 that is really called that
    });

    it('keeps TMDB\'s own translation of the default, which is not the English pattern', () => {
        expect(seasonTitle('Staffel 3', 3, t)).toBe('Staffel 3');
    });

    it('falls back to the number when there is no name', () => {
        expect(seasonTitle('', 2, t)).toBe('season.number:2');
        expect(seasonTitle(undefined, 0, t)).toBe('season.specials');
        expect(seasonTitle(undefined, undefined, t)).toBe('');
    });
});

describe('episodeTitle', () => {
    it('shows TMDB\'s English default "Episode N" in the site\'s language', () => {
        expect(episodeTitle('Episode 5', 5, t)).toBe('episode.number:5');
    });

    it('keeps a real title', () => {
        expect(episodeTitle('Pilot', 1, t)).toBe('Pilot');
        expect(episodeTitle('Episode 5: The Return', 5, t)).toBe('Episode 5: The Return');
        expect(episodeTitle('Episode #1.5', 5, t)).toBe('Episode #1.5');
    });

    it('falls back to the number when there is no name', () => {
        expect(episodeTitle(undefined, 7, t)).toBe('episode.number:7');
        expect(episodeTitle('  ', 7, t)).toBe('episode.number:7');
        expect(episodeTitle(undefined, undefined, t)).toBe('');
    });
});
