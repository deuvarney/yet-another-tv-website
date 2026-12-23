import { useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, FlaskConical, KeyRound, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppSelector } from '@/hooks/redux';
import { toggleSettingsDialog } from '@/utils/actionsHander';
import { getLastDemoMiss, subscribeToDemoMisses } from '@/services/demo/demoData';
import { selectDemoListPages, selectIsDemoMode } from '../AppContainer/selectors';
import { selectCurrentShowType, selectPopularShowsLoadedPages, selectTrendingShowsLoadedPages } from '../PopularTvShowsContainer/selectors';
import { SHOW_FILTER_TYPE } from '@/types/themoviedbTypes';
import { TMDB_KEY_HELP_URL, useDemoDate } from './useDemo';
import './styles.scss';

/**
 * Slim bar above the header: says what demo mode is, and how to get out of it.
 * `expected` shows it before demo mode has finished starting: a visitor with no key of their own is going to be in demo mode,
 * and waiting for it would push the whole page down by the banner's height once it arrives.
 */
export function DemoBanner({ expected = false }: { expected?: boolean }) {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const demoDate = useDemoDate();
    if (!isDemoMode && !expected) { return null; }

    return (
        <div className="demo-banner" role="region" aria-label="Demo mode">
            <FlaskConical aria-hidden="true" />
            <p>
                <strong>Demo mode.</strong>{' '}
                You&apos;re browsing a saved snapshot of TMDB{demoDate ? ` from ${demoDate}` : ''}, so shows and dates may be out of date.
            </p>
            <div className="demo-banner-actions">
                <button type="button" onClick={() => toggleSettingsDialog()}><KeyRound aria-hidden="true" />Use your own key</button>
                <a href={TMDB_KEY_HELP_URL} target="_blank" rel="noopener noreferrer">Get a free key<ArrowUpRight aria-hidden="true" /></a>
            </div>
        </div>
    );
}

/** Small "Demo" chip next to the settings button, so the mode is visible even after the banner scrolls away */
export function DemoPill() {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    if (!isDemoMode) { return null; }
    return (
        <button type="button" className="demo-pill" onClick={() => toggleSettingsDialog()} title="You're viewing demo data. Open settings to add your own TMDB key.">
            <FlaskConical aria-hidden="true" />Demo
        </button>
    );
}

/** Shown when a page asks for something that isn't in the snapshot */
export function DemoMissNotice() {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const miss = useSyncExternalStore(subscribeToDemoMisses, getLastDemoMiss);
    useLocation(); // re-evaluate when the route changes
    if (!isDemoMode || !miss || miss.pathname !== window.location.pathname) { return null; }

    return (
        <div className="demo-miss" role="alert">
            <div className="demo-miss-card">
                <span className="demo-miss-icon"><SearchX aria-hidden="true" /></span>
                <h1>That one isn&apos;t in the demo</h1>
                <p>The demo only includes a few hundred popular shows, with their first and latest seasons. Add your own TMDB key to see everything, live.</p>
                <div className="demo-miss-actions">
                    <Button asChild variant="outline" className="h-[40px] px-5 text-[15px]"><Link to="/">Back to the demo</Link></Button>
                    <Button className="h-[40px] px-5 text-[15px]" onClick={() => toggleSettingsDialog()}>Add API key</Button>
                </div>
            </div>
        </div>
    );
}

/** End of the home list in demo mode (the snapshot has a fixed number of pages) */
export function DemoEndNotice() {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const showType = useAppSelector(selectCurrentShowType);
    const pages = useAppSelector(selectDemoListPages);
    const loadedPopular = useAppSelector(selectPopularShowsLoadedPages);
    const loadedTrending = useAppSelector(selectTrendingShowsLoadedPages);
    const isTrending = showType === SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING;
    // Only once every page of the snapshot has been shown
    if (!isDemoMode || (isTrending ? loadedTrending < pages.trending : loadedPopular < pages.popular)) { return null; }
    return (
        <aside className="demo-end">
            <FlaskConical aria-hidden="true" />
            <div>
                <h2>That&apos;s the end of the demo list</h2>
                <p>With your own TMDB key this list keeps going, with live data, filters and every show on TMDB.</p>
            </div>
            <Button className="h-[40px] px-5 text-[15px]" onClick={() => toggleSettingsDialog()}>Add API key</Button>
        </aside>
    );
}

/** One line on the search page: demo search only covers the snapshot's shows */
export function DemoSearchNote() {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    if (!isDemoMode) { return null; }
    return (
        <p className="demo-search-note">
            <FlaskConical aria-hidden="true" />
            Demo search only covers a few hundred popular shows. <button type="button" onClick={() => toggleSettingsDialog()}>Add a key</button> to search all of TMDB.
        </p>
    );
}
