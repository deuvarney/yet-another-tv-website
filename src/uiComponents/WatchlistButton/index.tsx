import { useId } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, CalendarClock } from 'lucide-react';
import { useWatchlist } from '@/hooks/useWatchlist';
import { useI18n } from '@/i18n';
import { toggleSettingsDialog } from '@/utils/actionsHander';
import './styles.scss';

/**
 * "Add to watchlist" on the show page: the show goes on a list kept on this device, which the calendar reads. A link to the calendar once it is on.
 * In the demo the list is a fixed example: the button shows whether the show is on it, and does nothing (it says why, and how to get a list of one's own).
 */
export default function WatchlistButton({ showId, name }: { showId: number; name: string }) {
    const { t } = useI18n();
    const { has, add, remove, isLocked } = useWatchlist();
    const noteId = useId();
    const isOn = has(showId);
    return (
        <div className="watchlist-actions">
            <button type="button" className="watchlist-button" aria-pressed={isOn} aria-disabled={isLocked || undefined} aria-describedby={isLocked ? noteId : undefined}
                onClick={() => {
                    if (isLocked) { return; }
                    if (isOn) { remove(showId); } else { add({ id: showId, name }); }
                }}>
                {isOn ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
                {isOn ? (isLocked ? t('watchlist.demoOn') : t('watchlist.on')) : t('watchlist.add')}
            </button>
            {isOn && <Link className="watchlist-calendar-link" to="/calendar"><CalendarClock aria-hidden="true" />{t('watchlist.calendarLink')}</Link>}
            {isLocked && (
                <p id={noteId} className="watchlist-demo-note">
                    {t('watchlist.demoNote')}{' '}
                    <button type="button" onClick={() => toggleSettingsDialog()}>{t('demo.addKey')}</button>
                </p>
            )}
        </div>
    );
}
