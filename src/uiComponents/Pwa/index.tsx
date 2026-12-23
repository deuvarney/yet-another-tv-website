import { useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { useOnline } from './useOnline';
import './styles.scss';

/** Says what still works without a connection. Appears only while offline. */
export function OfflineNotice() {
    const online = useOnline();
    const { t } = useI18n();
    if (online) { return null; }
    return (
        <div className="pwa-notice pwa-notice-offline" role="status">
            <WifiOff aria-hidden="true" />
            <p>
                <strong>{t('pwa.offline.title')}</strong>{' '}
                {t('pwa.offline.text')}
            </p>
        </div>
    );
}

/**
 * Registers the service worker and, when a new version of the site has been downloaded, offers to reload into it.
 * It never reloads by itself, so nothing is swapped out under someone who is reading. Rendered in production builds only.
 */
export function UpdateNotice() {
    const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();
    // Choosing "Reload" waits for the new worker to take over, which can take a moment; the page reloads when it has
    const [updating, setUpdating] = useState(false);
    const { t } = useI18n();

    if (!needRefresh) { return null; }
    return (
        <div className="pwa-notice pwa-notice-update" role="status">
            <RefreshCw aria-hidden="true" />
            <p><strong>{t('pwa.update.title')}</strong> {t('pwa.update.text')}</p>
            <div className="pwa-notice-actions">
                <Button className="h-[36px] px-4 text-[14px]" disabled={updating} onClick={() => { setUpdating(true); void updateServiceWorker(true); }}>{t('pwa.update.reload')}</Button>
                <Button className="h-[36px] px-4 text-[14px]" variant="ghost" onClick={() => setNeedRefresh(false)}>{t('pwa.update.later')}</Button>
            </div>
        </div>
    );
}
