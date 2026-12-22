/**
 * TMDB dates are plain "YYYY-MM-DD" strings. `new Date('2026-12-29')` is parsed as UTC midnight, which shows as the
 * previous day west of Greenwich, so build the date from its parts in local time instead.
 */
export function formatAirDate(isoDate: string) {
    const [year, month, day] = isoDate.split('-').map(Number);
    const date = new Date(year, (month || 1) - 1, day || 1);
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}
