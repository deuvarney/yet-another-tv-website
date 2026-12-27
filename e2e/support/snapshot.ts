/**
 * A tiny, made-up TMDB snapshot for the browser tests: three invented shows in the same file layout that
 * scripts/buildDemoData.mjs writes to public/demo-data. The tests answer the app's /demo-data/ requests with it, so they
 * need no API key and no network, and the content never changes.
 *
 * The tests pin "today" to TODAY below, so the dates here are absolute: the next episode is 5 days away.
 */

export const TODAY = '2026-12-15T12:00:00';

type Json = Record<string, unknown>;

const people = {
    ada: { id: 1, name: 'Ada Marlowe', profile_path: null },
    ben: { id: 2, name: 'Ben Okafor', profile_path: null },
    cleo: { id: 3, name: 'Cleo Ventura', profile_path: null },
    dara: { id: 4, name: 'Dara Quill', profile_path: null },
};

interface ShowSpec {
    id: number;
    name: string;
    overview: string;
    genres: Array<{ id: number; name: string }>;
    country: string;
    language: string;
    firstAired: string;
    popularity: number;
    /** The average rating in the search results: they differ, so the Rating filter and the Sort order have something to do */
    rating: number;
    /** Episodes per season, and the air date of the first episode of each */
    seasons: Array<{ episodes: number; start: string; undated?: boolean }>;
    /** A "Specials" season (season 0): TMDB gives it no date and no rating */
    specials?: { episodes: number };
    status: string;
}

const SHOWS: ShowSpec[] = [
    {
        id: 9001, name: 'The Lighthouse Keepers', overview: 'Two sisters inherit a lighthouse and the secrets in its cellar.',
        genres: [{ id: 18, name: 'Drama' }, { id: 9648, name: 'Mystery' }], country: 'GB', language: 'en', firstAired: '2025-03-04', popularity: 300, rating: 7.2,
        // Season 2: two episodes are out, the third is on 2026-12-20 (5 days after TODAY). Season 3 is announced: it starts in 2027.
        seasons: [{ episodes: 4, start: '2025-03-04' }, { episodes: 3, start: '2026-12-06' }, { episodes: 5, start: '2027-03-01' }], status: 'Returning Series',
    },
    {
        id: 9002, name: 'Moonlit Bakery', overview: 'A night-shift bakery where every customer has a story.',
        genres: [{ id: 35, name: 'Comedy' }], country: 'US', language: 'en', firstAired: '2024-09-10', popularity: 200, rating: 8.1,
        seasons: [{ episodes: 2, start: '2024-09-10' }], status: 'Ended',
    },
    {
        id: 9003, name: 'Silent Harbor', overview: 'A fishing town keeps a promise nobody remembers making.',
        genres: [{ id: 18, name: 'Drama' }], country: 'KR', language: 'ko', firstAired: '2023-05-01', popularity: 100, rating: 6.4,
        // Season 2 aired (it has episodes and a rating) but TMDB has no air date for it, as for some real seasons
        seasons: [{ episodes: 2, start: '2023-05-01' }, { episodes: 3, start: '2023-09-01', undated: true }], specials: { episodes: 2 }, status: 'Ended',
    },
];

const addDays = (isoDate: string, days: number) => {
    const [year, month, day] = isoDate.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return date.toISOString().slice(0, 10);
};

const summary = (show: ShowSpec) => ({
    id: show.id, name: show.name, original_name: show.name, overview: show.overview, poster_path: `/poster${show.id}.jpg`, backdrop_path: `/backdrop${show.id}.jpg`,
    genre_ids: show.genres.map((genre) => genre.id), first_air_date: show.firstAired, original_language: show.language, origin_country: [show.country],
    popularity: show.popularity, vote_average: show.rating, vote_count: 120,
});

const episode = (show: ShowSpec, seasonNumber: number, number: number, airDate: string) => ({
    id: show.id * 1000 + seasonNumber * 100 + number, name: show.id === 9002 && number === 2 ? `Episode ${number}` : `${show.name}: S${seasonNumber}E${number}`, overview: `What happens in episode ${number} of season ${seasonNumber}.`,
    air_date: airDate, episode_number: number, season_number: seasonNumber, still_path: null, runtime: 45, vote_average: 7.5, vote_count: 10, production_code: null,
    guest_stars: [{ ...people.dara, character: 'The Visitor', order: 500 }],
    crew: [{ ...people.ben, job: 'Director' }],
});

function seasonFiles(show: ShowSpec, files: Record<string, Json>) {
    if (show.specials) {
        files[`tv/${show.id}/season/0.json`] = {
            id: show.id * 10, name: 'Specials', overview: '', air_date: null, poster_path: null, season_number: 0, vote_average: 0,
            episodes: Array.from({ length: show.specials.episodes }, (_, i) => episode(show, 0, i + 1, '2023-12-24')),
        };
        files[`tv/${show.id}/season/0.videos.json`] = { id: show.id * 10, results: [] };
        files[`tv/${show.id}/season/0.images.json`] = { id: show.id * 10, posters: [] };
    }
    show.seasons.forEach((spec, index) => {
        const seasonNumber = index + 1;
        const episodes = Array.from({ length: spec.episodes }, (_, i) => episode(show, seasonNumber, i + 1, addDays(spec.start, i * 7)));
        files[`tv/${show.id}/season/${seasonNumber}.json`] = {
            id: show.id * 10 + seasonNumber, name: `Season ${seasonNumber}`, overview: `The story of season ${seasonNumber}.`, air_date: spec.undated ? null : spec.start,
            poster_path: null, season_number: seasonNumber, vote_average: 8, episodes,
        };
        files[`tv/${show.id}/season/${seasonNumber}.videos.json`] = { id: show.id * 10 + seasonNumber, results: seasonNumber === 1 ? [{ key: 'dQw4w9WgXcQ', name: 'Official Trailer', type: 'Trailer', site: 'YouTube', iso_639_1: 'en', official: true }] : [] };
        // The first show's first season has posters, which makes the season page's poster carousel appear
        const posters = show.id === 9001 && seasonNumber === 1 ? [1, 2, 3].map((n) => ({ file_path: `/season-poster-${n}.jpg`, iso_639_1: 'en', width: 500, height: 750, vote_average: 5 })) : [];
        files[`tv/${show.id}/season/${seasonNumber}.images.json`] = { id: show.id * 10 + seasonNumber, posters };
    });
}

/** Every file of the snapshot: path (relative to demo-data/) -> JSON */
export function snapshot(): Record<string, Json> {
    const files: Record<string, Json> = {};
    const list = (page: number) => ({ page, total_pages: 1, total_results: SHOWS.length, results: SHOWS.map(summary) });

    files['meta.json'] = { version: 1, generatedAt: '2026-12-01T12:00:00.000Z', showCount: SHOWS.length, popularPages: 1, trendingPages: 1 };
    files['popular/1.json'] = list(1);
    files['trending/1.json'] = list(1);
    files['index.json'] = SHOWS.map(summary) as unknown as Json;
    files['genres.json'] = { genres: [{ id: 18, name: 'Drama' }, { id: 35, name: 'Comedy' }, { id: 9648, name: 'Mystery' }] };

    // German titles and descriptions for two of the three shows (translations/<language>.json, by show id). The third has none, so
    // it stays English, and there is no file for the other languages at all.
    files['translations/de.json'] = {
        9001: { name: 'Die Leuchtturmwärter', overview: 'Zwei Schwestern erben einen Leuchtturm und die Geheimnisse in seinem Keller.', tagline: 'Der Leuchtturm der Wärter' },
        9002: { name: 'Mondschein-Bäckerei', overview: 'Eine Nachtschicht-Bäckerei, in der jeder Kunde eine Geschichte hat.' },
    };

    for (const show of SHOWS) {
        // The season that is running now (or ran last): announced seasons, which start after TODAY, come after it
        const lastSeason = show.seasons.filter((spec) => !spec.undated && spec.start <= '2026-12-15').length;
        const lastStart = show.seasons[lastSeason - 1].start;
        const aired = (spec: { episodes: number; start: string }) => Array.from({ length: spec.episodes }, (_, i) => addDays(spec.start, i * 7)).filter((date) => date <= '2026-12-15');
        const lastAired = aired(show.seasons[lastSeason - 1]);
        const upcoming = Array.from({ length: show.seasons[lastSeason - 1].episodes }, (_, i) => addDays(lastStart, i * 7)).find((date) => date > '2026-12-15');
        const lastEpisodeNumber = lastAired.length;

        files[`tv/${show.id}.json`] = {
            ...summary(show), genres: show.genres, genre_ids: undefined, created_by: [{ ...people.ada, credit_id: 'x', original_name: people.ada.name, gender: 1 }],
            episode_run_time: [45], homepage: '', in_production: show.status !== 'Ended', languages: [show.language], last_air_date: lastAired.at(-1),
            last_episode_to_air: lastEpisodeNumber ? episode(show, lastSeason, lastEpisodeNumber, lastAired.at(-1)!) : null,
            next_episode_to_air: upcoming ? episode(show, lastSeason, lastEpisodeNumber + 1, upcoming) : null,
            networks: [{ id: 1, name: 'Made-up Network', logo_path: null, origin_country: show.country }],
            number_of_episodes: show.seasons.reduce((sum, season) => sum + season.episodes, 0), number_of_seasons: show.seasons.length,
            production_companies: [{ id: 1, name: 'Invented Pictures', logo_path: null, origin_country: show.country }],
            seasons: [...(show.specials ? [{ id: show.id * 10, name: 'Specials', season_number: 0, episode_count: show.specials.episodes, air_date: null, overview: '', poster_path: null, vote_average: 0 }] : []), ...show.seasons.map((season, index) => ({ id: show.id * 10 + index + 1, name: `Season ${index + 1}`, season_number: index + 1, episode_count: season.episodes, air_date: season.undated ? null : season.start, overview: '', poster_path: null, vote_average: 8 }))],
            spoken_languages: [{ english_name: show.language === 'ko' ? 'Korean' : 'English', iso_639_1: show.language, name: show.language }],
            status: show.status, tagline: `The tagline of ${show.name}`, type: 'Scripted',
        };
        files[`tv/${show.id}/credits.json`] = {
            id: show.id,
            cast: [
                { ...people.cleo, order: 0, total_episode_count: 7, roles: [{ character: 'Mara Quinn', episode_count: 7 }] },
                { ...people.dara, order: 1, total_episode_count: 5, roles: [{ character: 'The Visitor', episode_count: 5 }] },
            ],
            crew: [{ ...people.ada, jobs: [{ job: 'Creator', episode_count: 7 }] }, { ...people.ben, jobs: [{ job: 'Director', episode_count: 4 }] }],
        };
        seasonFiles(show, files);
    }
    return files;
}
