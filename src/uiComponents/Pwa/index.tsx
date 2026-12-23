import { useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/button';
import { useOnline } from './useOnline';
import './styles.scss';

/** Says what still works without a connection. Appears only while offline. */
export function OfflineNotice() {
    const online = useOnline();
    if (online) { return null; }
    return (
        <div className="pwa-notice pwa-notice-offline" role="status">
            <WifiOff aria-hidden="true" />
            <p>
                <strong>You&apos;re offline.</strong>{' '}
                Pages and posters you&apos;ve already opened still work. Searching, and shows you haven&apos;t seen yet, need a connection.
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

    if (!needRefresh) { return null; }
    return (
        <div className="pwa-notice pwa-notice-update" role="status">
            <RefreshCw aria-hidden="true" />
            <p><strong>A new version is ready.</strong> Reload to get it.</p>
            <div className="pwa-notice-actions">
                <Button className="h-[36px] px-4 text-[14px]" disabled={updating} onClick={() => { setUpdating(true); void updateServiceWorker(true); }}>Reload</Button>
                <Button className="h-[36px] px-4 text-[14px]" variant="ghost" onClick={() => setNeedRefresh(false)}>Not now</Button>
            </div>
        </div>
    );
}
