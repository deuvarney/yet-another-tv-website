import type { MessageKey, Params } from '@/i18n';

/** The two single-choice filters of the search results page (Rating, Sort), as plain data so they can be tested without React */

export type SortOrder = 'relevance' | 'rating' | 'newest';
export const DEFAULT_SORT: SortOrder = 'relevance';
/** Minimum average rating; 0 means "Any" */
export const MIN_RATINGS = [0, 6, 7, 8];
export const DEFAULT_MIN_RATING = 0;

export interface ChoiceOption {
    value: string;
    /** The full name, in the panel and on the button */
    label: string;
    /** A word or two for the badge on a button that is only an icon (a phone); none for the default choice */
    short?: string;
}

type Translate = (key: MessageKey, params?: Params) => string;

export function ratingChoices(t: Translate): ChoiceOption[] {
    return MIN_RATINGS.map((rating) => {
        if (!rating) { return { value: String(rating), label: t('searchResults.any') }; }
        const label = t('searchResults.ratingMin', { rating });
        return { value: String(rating), label, short: label };
    });
}

export function sortChoices(t: Translate): ChoiceOption[] {
    return [
        { value: 'relevance', label: t('searchResults.sortRelevance') },
        { value: 'rating', label: t('searchResults.sortRating'), short: t('searchResults.sortRatingShort') },
        { value: 'newest', label: t('searchResults.sortNewest'), short: t('searchResults.sortNewestShort') },
    ];
}

/** What a choice button shows for the current value: its full label, the short form for the badge, and whether it differs from the default (so the button lights up) */
export function choiceSummary(options: ChoiceOption[], value: string, defaultValue: string) {
    const current = options.find((option) => option.value === value) ?? options.find((option) => option.value === defaultValue);
    const isActive = !!current && current.value !== defaultValue;
    return { label: current?.label ?? '', short: isActive ? current?.short : undefined, isActive };
}

/** Whether anything on the results page is set away from its default: the filters (which hide shows) and the sort order (which does not) */
export function hasCustomChoices(state: { genres: number; decades: number; languages: number; minRating: number; sort: SortOrder }) {
    return state.genres > 0 || state.decades > 0 || state.languages > 0 || state.minRating !== DEFAULT_MIN_RATING || state.sort !== DEFAULT_SORT;
}
