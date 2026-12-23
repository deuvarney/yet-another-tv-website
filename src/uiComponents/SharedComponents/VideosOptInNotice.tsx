import { useState } from 'react';
import { CirclePlay, X } from 'lucide-react';
import { toggleSettingsDialog } from '@/utils/actionsHander';
import { useAppSelector } from '@/hooks/redux';
import { selectIsDemoMode, selectIsInitialStateLoaded, selectIsYoutubeEnabled } from '../AppContainer/selectors';
import ContentContainer from '../base/ContentContainer';

import './styles.scss';

const DISMISSED_KEY = 'hideVideosOptInNotice';

interface VideosOptInNoticeProps {
    /** What the videos are called on this page, e.g. "season" or "episode" */
    scope: 'season' | 'episode';
}

/**
 * Shown where videos would be when the "Trailers & videos" setting is off, so people know the feature exists.
 * Hidden for episodes in demo mode (the snapshot only has season videos), until the settings have loaded, and once dismissed.
 */
export default function VideosOptInNotice(props: VideosOptInNoticeProps) {
    const isEnabled = useAppSelector(selectIsYoutubeEnabled);
    const isSettingsLoaded = useAppSelector(selectIsInitialStateLoaded);
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const [dismissed, setDismissed] = useState(() => {
        try { return localStorage.getItem(DISMISSED_KEY) === '1'; } catch { return false; }
    });

    if (isEnabled || !isSettingsLoaded || (isDemoMode && props.scope === 'episode') || dismissed) { return null; }

    function dismiss() {
        setDismissed(true);
        try { localStorage.setItem(DISMISSED_KEY, '1'); } catch { /* storage unavailable: hide for this visit only */ }
    }

    return (
        <ContentContainer className="videos-opt-in">
            <span className="videos-opt-in-icon"><CirclePlay aria-hidden="true" /></span>
            <div className="videos-opt-in-text">
                <strong>Trailers and clips are turned off</strong>
                <p>Turn on <em>Trailers &amp; videos</em> in Settings to watch this {props.scope}&apos;s trailers and clips here, when TMDB has any.</p>
            </div>
            <button type="button" className="videos-opt-in-action" onClick={() => toggleSettingsDialog()}>Turn on in Settings</button>
            <button type="button" className="videos-opt-in-dismiss" onClick={dismiss} aria-label="Hide this message" title="Hide this message">
                <X aria-hidden="true" />
            </button>
        </ContentContainer>
    );
}
