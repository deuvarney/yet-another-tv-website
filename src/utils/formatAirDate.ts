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

/** "Dec 15, 2026": a full date, always with the year */
export function formatLongDate(isoDate?: string) {
    if (!isoDate) { return ''; }
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, (month || 1) - 1, day || 1).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** 95 -> "1h 35m", 42 -> "42m" */
export function formatRuntime(minutes?: number | null) {
    if (!minutes) { return ''; }
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return hours ? `${hours}h${rest ? ` ${rest}m` : ''}` : `${rest}m`;
}

/** Whole calendar days from today to a TMDB date ("YYYY-MM-DD"): 0 = today, negative = already past */
export function daysUntil(isoDate?: string | null) {
    if (!isoDate) { return null; }
    const [year, month, day] = isoDate.split('-').map(Number);
    const target = new Date(year, (month || 1) - 1, day || 1);
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.round((target.getTime() - startOfToday.getTime()) / 86_400_000);
}

/**
 * "Today", "Tomorrow", "In 5 days", "In 3 weeks": how far away an air date is. TMDB gives a date, not a time or a time zone,
 * so this stays at day precision. Empty for dates in the past (or missing), so stale data never claims something is coming.
 */
export function formatCountdown(isoDate?: string | null) {
    const days = daysUntil(isoDate);
    if (days === null || days < 0) { return ''; }
    if (days === 0) { return 'Today'; }
    if (days === 1) { return 'Tomorrow'; }
    if (days < 14) { return `In ${days} days`; }
    if (days < 60) { return `In ${Math.round(days / 7)} weeks`; }
    return `In ${Math.round(days / 30)} months`;
}
