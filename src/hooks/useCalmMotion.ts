import { useEffect, useSyncExternalStore } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { selectCalmMode } from '@/uiComponents/AppContainer/selectors';
import { isCalmMotion } from '@/utils/calmMotion';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
    const query = window.matchMedia(QUERY);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}
const deviceAsksForReducedMotion = () => window.matchMedia(QUERY).matches;

/** True when animation and auto-moving content should be off: the visitor's Calm mode choice, else the device's setting */
export function useCalmMotion(): boolean {
    const setting = useAppSelector(selectCalmMode);
    const device = useSyncExternalStore(subscribe, deviceAsksForReducedMotion, () => false);
    return isCalmMotion(setting, device);
}

/** Tells the stylesheet which way to go: <html data-calm="on|off"> (CSS: index.css) */
export function useApplyCalmMotion() {
    const calm = useCalmMotion();
    useEffect(() => {
        document.documentElement.dataset.calm = calm ? 'on' : 'off';
    }, [calm]);
}
