import { describe, expect, it } from 'vitest';
import { isAppPage, isDemoData, isImage, isTmdbApi } from './routes';

const ORIGIN = 'https://deuvarney.github.io';
const BASE = '/yet-another-tv-website/';
const url = (path: string) => new URL(path, ORIGIN);

describe('isAppPage', () => {
    it('is true for the home page and for deep links', () => {
        expect(isAppPage(url(BASE), ORIGIN, BASE)).toBe(true);
        expect(isAppPage(url(`${BASE}show/9001`), ORIGIN, BASE)).toBe(true);
        expect(isAppPage(url(`${BASE}show/9001/season/2/episode/1`), ORIGIN, BASE)).toBe(true);
        expect(isAppPage(url(`${BASE}search?q=harbor`), ORIGIN, BASE)).toBe(true);
    });

    it('is false for files, so a missing one stays missing instead of becoming the home page', () => {
        expect(isAppPage(url(`${BASE}sitemap.xml`), ORIGIN, BASE)).toBe(false);
        expect(isAppPage(url(`${BASE}assets/index-abc.js`), ORIGIN, BASE)).toBe(false);
        expect(isAppPage(url(`${BASE}favicon.ico`), ORIGIN, BASE)).toBe(false);
    });

    it('is false for the demo snapshot, other sites and other projects on the same host', () => {
        expect(isAppPage(url(`${BASE}demo-data/meta.json`), ORIGIN, BASE)).toBe(false);
        expect(isAppPage(new URL('https://example.com/yet-another-tv-website/'), ORIGIN, BASE)).toBe(false);
        expect(isAppPage(url('/another-project/'), ORIGIN, BASE)).toBe(false);
    });

    it('works when the site is served from the root', () => {
        expect(isAppPage(url('/show/1'), ORIGIN, '/')).toBe(true);
        expect(isAppPage(url('/demo-data/meta.json'), ORIGIN, '/')).toBe(false);
    });
});

describe('isDemoData', () => {
    it('matches the snapshot under the base path only', () => {
        expect(isDemoData(url(`${BASE}demo-data/tv/1.json`), ORIGIN, BASE)).toBe(true);
        expect(isDemoData(url(`${BASE}show/1`), ORIGIN, BASE)).toBe(false);
        expect(isDemoData(new URL('https://example.com/yet-another-tv-website/demo-data/a.json'), ORIGIN, BASE)).toBe(false);
    });
});

describe('isImage / isTmdbApi', () => {
    it('knows the image hosts', () => {
        expect(isImage(new URL('https://image.tmdb.org/t/p/w342/a.jpg'))).toBe(true);
        expect(isImage(new URL('https://i.ytimg.com/vi/abc/hqdefault.jpg'))).toBe(true);
        expect(isImage(new URL('https://api.themoviedb.org/3/tv/1'))).toBe(false);
    });

    it('knows the API host', () => {
        expect(isTmdbApi(new URL('https://api.themoviedb.org/3/tv/1?api_key=x'))).toBe(true);
        expect(isTmdbApi(new URL('https://image.tmdb.org/t/p/w342/a.jpg'))).toBe(false);
    });
});
