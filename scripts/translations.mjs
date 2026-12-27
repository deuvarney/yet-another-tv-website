/**
 * Which of TMDB's translations of a show the demo snapshot keeps for each language of the site.
 *
 * TMDB lists a show's translations as `{ iso_639_1, iso_3166_1, data: { name, overview, tagline } }`, one per language and
 * region (Portuguese is `pt`/`BR` and `pt`/`PT`, Chinese is `zh`/`CN`, `zh`/`TW`, ...). The site's languages are matched to them
 * here, and only the text the site shows is kept.
 */

/**
 * `regions` are tried in order. `anyRegion` also accepts another region of the same language when none of them is there. It is off
 * where the regions differ in script or vocabulary enough that a wrong one is worse than English: Brazilian vs European
 * Portuguese, Simplified vs Traditional Chinese.
 */
export const LOCALE_MATCH = {
    'zh-Hans': { language: 'zh', regions: ['CN', 'SG'], anyRegion: false },
    hi: { language: 'hi', regions: ['IN'], anyRegion: true },
    es: { language: 'es', regions: ['ES', 'MX'], anyRegion: true },
    ar: { language: 'ar', regions: ['SA', 'AE'], anyRegion: true },
    'pt-BR': { language: 'pt', regions: ['BR'], anyRegion: false },
    fr: { language: 'fr', regions: ['FR', 'CA'], anyRegion: true },
    ja: { language: 'ja', regions: ['JP'], anyRegion: true },
    de: { language: 'de', regions: ['DE', 'AT', 'CH'], anyRegion: true },
};

const FIELDS = ['name', 'overview', 'tagline'];

/** The translations of a language, best match first */
function candidates(translations, { language, regions, anyRegion }) {
    const ofLanguage = translations.filter((entry) => entry.iso_639_1 === language);
    const preferred = regions.map((region) => ofLanguage.find((entry) => entry.iso_3166_1 === region)).filter(Boolean);
    return anyRegion ? [...preferred, ...ofLanguage.filter((entry) => !preferred.includes(entry))] : preferred;
}

/**
 * The text to keep for one show in one language: for each field the first non-blank value among the matching translations, and
 * nothing where it is blank or the same as the English (the snapshot already has that). Returns null when there is nothing.
 */
export function pickTranslation(translations, locale, english = {}) {
    const match = LOCALE_MATCH[locale];
    if (!match || !Array.isArray(translations)) { return null; }
    const found = candidates(translations, match);
    const picked = {};
    for (const field of FIELDS) {
        const value = found.map((entry) => entry.data?.[field]?.trim()).find(Boolean);
        if (value && value !== english[field]) { picked[field] = value; }
    }
    return Object.keys(picked).length ? picked : null;
}
