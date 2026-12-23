import { useAppSelector } from '@/hooks/redux';
import { useI18n } from '@/i18n';
import { selectDemoGeneratedAt } from '../AppContainer/selectors';

export const TMDB_KEY_HELP_URL = 'https://developer.themoviedb.org/v4/docs/getting-started';

/** "March 2026": when the snapshot was taken */
export function useDemoDate() {
    const generatedAt = useAppSelector(selectDemoGeneratedAt);
    const { formatLocale } = useI18n();
    const date = generatedAt ? new Date(generatedAt) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(formatLocale, { month: 'long', year: 'numeric' }) : '';
}
