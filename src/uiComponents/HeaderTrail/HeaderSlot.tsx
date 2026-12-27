import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { HeaderTrail } from './HeaderTrail';
import { getHeaderPageState, subscribeHeaderPage } from './store';
import { trailParts } from './trailParts';
import './styles.scss';

interface HeaderSlotProps {
    /** The search bar */
    children: ReactNode;
}

/**
 * The header's middle cell. It holds the search bar, and on show, season and episode pages, once the page's own heading has scrolled
 * away, swaps it for a trail naming the page (the two are stacked in one cell, so the header never changes height). The bar stays
 * while it is in use: the input has focus or its results are open (focus is inside it in both cases), and focusing it, by Tab or by
 * the search button, brings it back.
 */
export function HeaderSlot(props: HeaderSlotProps) {
    const { children } = props;
    const { t } = useI18n();
    const { page, headingGone } = useSyncExternalStore(subscribeHeaderPage, getHeaderPageState);
    const searchRef = useRef<HTMLDivElement>(null);
    const [searchInUse, setSearchInUse] = useState(false);

    const checkSearchInUse = useCallback(() => {
        setSearchInUse(!!searchRef.current?.contains(document.activeElement));
    }, []);
    // Focus moves in two steps (blur, then focus), and the input is re-created when the results open: look where it ended up
    const checkSoon = useCallback(() => { setTimeout(checkSearchInUse, 0); }, [checkSearchInUse]);
    // A page change can remove the focused element without a blur
    useEffect(checkSearchInUse, [checkSearchInUse, page]);

    const openSearch = useCallback(() => {
        searchRef.current?.querySelector<HTMLInputElement>('input')?.focus();
    }, []);

    const showTrail = !!page && headingGone && !searchInUse;

    return (
        <div className="app-header-slot" data-trail={showTrail ? 'on' : undefined}>
            {!!page && <HeaderTrail parts={trailParts(page, t)} onSearch={openSearch} faded={!showTrail} inert={!headingGone} />}
            <div className="app-header-slot-search" ref={searchRef} onFocus={checkSearchInUse} onBlur={checkSoon}>{children}</div>
        </div>
    );
}
