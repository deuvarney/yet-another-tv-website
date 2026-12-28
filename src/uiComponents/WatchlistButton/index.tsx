import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, CalendarClock } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useWatchlist } from '@/utils/watchlist';
import './styles.scss';

/** "Add to watchlist" on the show page: the show goes on a list kept on this device, which the calendar reads. A link to the calendar once it is on. */
export default function WatchlistButton({ showId, name }: { showId: number; name: string }) {
    const { t } = useI18n();
    const { has, add, remove } = useWatchlist();
    const isOn = has(showId);
    return (
        <div className="watchlist-actions">
            <button type="button" className="watchlist-button" aria-pressed={isOn} onClick={() => (isOn ? remove(showId) : add({ id: showId, name }))}>
                {isOn ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
                {isOn ? t('watchlist.on') : t('watchlist.add')}
            </button>
            {isOn && <Link className="watchlist-calendar-link" to="/calendar"><CalendarClock aria-hidden="true" />{t('watchlist.calendarLink')}</Link>}
        </div>
    );
}
