import { useLayoutEffect, useRef } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { useI18n } from '@/i18n';
import { thumbStart } from '@/utils/thumbPosition';
import './styles.scss';

export interface ShowTypeSwitchProps {
    isPopularSelected: boolean;
    isTrendingSelected: boolean;
    onPopularClicked: () => void;
    onTrendingClicked: () => void;
}

/**
 * Popular | Trending. A pill thumb slides under the selected option.
 *
 * On wide screens both buttons are the same width and the thumb is simply half the track (pure CSS). On a phone (styles.scss) only the
 * selected button shows its label, so the buttons differ in width, and the label opens and closes with an animation: the thumb is
 * then sized and placed from the selected button as measured here. A ResizeObserver reports every frame of that animation, so the
 * thumb follows it exactly (and in Calm mode, where nothing animates, it just jumps).
 *
 * Each label also reserves the width of the other one (`data-sizer`, drawn invisibly by styles.scss), so the open label is always as wide
 * as the wider of the two and the switch keeps one width whichever option is selected: the centred switch and chips do not shift.
 */
export function ShowTypeSwitch({ isPopularSelected, isTrendingSelected, onPopularClicked, onTrendingClicked }: ShowTypeSwitchProps) {
    const { t, dir } = useI18n();
    const track = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const element = track.current;
        if (!element) { return; }
        const update = () => {
            const selected = element.querySelector<HTMLElement>('button[aria-pressed="true"]');
            if (!selected) { return; }
            const rtl = getComputedStyle(element).direction === 'rtl';
            element.style.setProperty('--thumb-start', `${thumbStart(selected.offsetLeft, selected.offsetWidth, element.clientWidth, rtl)}px`);
            element.style.setProperty('--thumb-width', `${selected.offsetWidth}px`);
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        element.querySelectorAll('button').forEach((button) => observer.observe(button));
        return () => observer.disconnect();
    }, [isTrendingSelected, dir]);

    // Both buttons keep their full text in the page when only the icon shows, so it is still their accessible name
    return (
        <div ref={track} className="show-type-switch" role="group" aria-label={t('home.showList')} data-selected={isTrendingSelected ? 'trending' : 'popular'}>
            <span className="show-type-switch-thumb" aria-hidden="true" />
            <button type="button" aria-pressed={isPopularSelected} onClick={onPopularClicked}><Sparkles aria-hidden="true" /><span className="show-type-label"><span data-sizer={t('home.trending')}>{t('home.popular')}</span></span></button>
            <button type="button" aria-pressed={isTrendingSelected} onClick={onTrendingClicked}><Flame aria-hidden="true" /><span className="show-type-label"><span data-sizer={t('home.popular')}>{t('home.trending')}</span></span></button>
        </div>
    );
}

export default ShowTypeSwitch;
