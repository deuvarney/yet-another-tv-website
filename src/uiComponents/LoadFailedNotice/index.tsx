import { useEffect, useRef } from 'react';
import { CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { useOnline } from '../Pwa/useOnline';
import './styles.scss';

export type LoadFailedVariant = 'page' | 'list' | 'search';

interface LoadFailedNoticeProps {
    /** What failed to load: picks the wording */
    variant?: LoadFailedVariant;
    /** Asks again. Also called by itself when the connection comes back after the notice appeared offline */
    onRetry: () => void;
    className?: string;
}

/**
 * Said in the page's own area when what it needs could not be loaded (no connection, or TMDB did not answer), instead of a skeleton
 * that never finishes or an empty list. Offline it says the page was not saved on this device and loads it again by itself when the
 * connection returns; online it offers a retry button.
 */
export function LoadFailedNotice({ variant = 'page', onRetry, className = '' }: LoadFailedNoticeProps) {
    const online = useOnline();
    const { t } = useI18n();
    const wasOffline = useRef(!online);
    const retryRef = useRef(onRetry);
    useEffect(() => { retryRef.current = onRetry; }, [onRetry]);

    useEffect(() => {
        if (!online) { wasOffline.current = true; return; }
        if (wasOffline.current) {
            wasOffline.current = false;
            retryRef.current();
        }
    }, [online]);

    const Icon = online ? CloudOff : WifiOff;
    const text = online ? t('loadFailed.text') : t(`loadFailed.${variant}Offline`);
    return (
        <div className={`load-failed ${className}`.trim()} role="alert" data-testid="load-failed">
            <Icon aria-hidden="true" />
            <h2>{online ? t('loadFailed.title') : t('pwa.offline.title')}</h2>
            <p>{text}</p>
            {online && (
                <Button variant="outline" className="h-[40px] px-5 text-[15px]" onClick={onRetry}>
                    <RefreshCw aria-hidden="true" />{t('loadFailed.retry')}
                </Button>
            )}
        </div>
    );
}
