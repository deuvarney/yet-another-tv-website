import { NavLink } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useWatchlist } from '@/hooks/useWatchlist';

/** The header button for the watchlist and upcoming episodes (the same size and look as the language and Settings buttons), with how many shows are on the list */
export default function WatchlistLink() {
    const { t } = useI18n();
    const { shows } = useWatchlist();
    // The count is drawn on the button, so it is part of the name too (a name must contain the text that is shown)
    const count = shows.length > 99 ? '99+' : String(shows.length);
    const label = shows.length ? `${t('header.calendar')} (${count})` : t('header.calendar');
    return (
        // px sizes: the app's 10px root font-size shrinks rem-based Tailwind sizes. NavLink sets aria-current on the calendar page.
        <NavLink to="/calendar" aria-label={label} title={label} data-testid="watchlist-link"
            className="group relative inline-flex h-[44px] w-[44px] items-center justify-center rounded-[10px] border border-primary/45 bg-white/10 text-primary transition-colors hover:bg-white/20 aria-[current=page]:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(color:--yatw-accent)">
            <CalendarDays aria-hidden="true" className="h-[24px] w-[24px] transition-transform duration-300 ease-out group-hover:scale-110" />
            {shows.length > 0 && (
                // Drawn by CSS (not text in the page): the number is in the link's name, and a screen reader would hear it twice
                <span aria-hidden="true" data-testid="watchlist-count" data-count={count}
                    className="absolute -top-[6px] -end-[6px] grid h-[20px] min-w-[20px] place-items-center rounded-full bg-primary px-[5px] text-[11px] font-bold leading-none text-[#0d1726] ring-2 ring-[#292b34] after:content-[attr(data-count)]" />
            )}
        </NavLink>
    );
}
