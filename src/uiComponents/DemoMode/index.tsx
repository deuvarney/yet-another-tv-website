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
import { useI18n } from '@/i18n';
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
    const { t } = useI18n();
    if (!isDemoMode && !expected) { return null; }

    return (
        <div className="demo-banner" role="region" aria-label={t('demo.label')}>
            <FlaskConical aria-hidden="true" />
            <p>
                <strong>{t('demo.banner.title')}</strong>{' '}
                {demoDate ? t('demo.banner.textDated', { date: demoDate }) : t('demo.banner.text')}
            </p>
            <div className="demo-banner-actions">
                <button type="button" onClick={() => toggleSettingsDialog()}><KeyRound aria-hidden="true" />{t('demo.banner.useOwnKey')}</button>
                <a href={TMDB_KEY_HELP_URL} target="_blank" rel="noopener noreferrer">{t('demo.banner.getKey')}<ArrowUpRight aria-hidden="true" /></a>
            </div>
        </div>
    );
}

/** Small "Demo" chip next to the settings button, so the mode is visible even after the banner scrolls away */
export function DemoPill() {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const { t } = useI18n();
    if (!isDemoMode) { return null; }
    return (
        <button type="button" className="demo-pill" onClick={() => toggleSettingsDialog()} title={t('demo.pill.title')}>
            <FlaskConical aria-hidden="true" />{t('demo.pill.label')}
        </button>
    );
}

/** Shown when a page asks for something that isn't in the snapshot */
export function DemoMissNotice() {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const miss = useSyncExternalStore(subscribeToDemoMisses, getLastDemoMiss);
    const { t } = useI18n();
    useLocation(); // re-evaluate when the route changes
    if (!isDemoMode || !miss || miss.pathname !== window.location.pathname) { return null; }

    return (
        <div className="demo-miss" role="alert">
            <div className="demo-miss-card">
                <span className="demo-miss-icon"><SearchX aria-hidden="true" /></span>
                <h1>{t('demo.miss.title')}</h1>
                <p>{t('demo.miss.text')}</p>
                <div className="demo-miss-actions">
                    <Button asChild variant="outline" className="h-[40px] px-5 text-[15px]"><Link to="/">{t('demo.miss.back')}</Link></Button>
                    <Button className="h-[40px] px-5 text-[15px]" onClick={() => toggleSettingsDialog()}>{t('demo.addKey')}</Button>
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
    const { t } = useI18n();
    const isTrending = showType === SHOW_FILTER_TYPE.SHOW_TYPE_TRENDING;
    // Only once every page of the snapshot has been shown
    if (!isDemoMode || (isTrending ? loadedTrending < pages.trending : loadedPopular < pages.popular)) { return null; }
    return (
        <aside className="demo-end">
            <FlaskConical aria-hidden="true" />
            <div>
                <h2>{t('demo.end.title')}</h2>
                <p>{t('demo.end.text')}</p>
            </div>
            <Button className="h-[40px] px-5 text-[15px]" onClick={() => toggleSettingsDialog()}>{t('demo.addKey')}</Button>
        </aside>
    );
}

/** One line on the search page: demo search only covers the snapshot's shows */
export function DemoSearchNote() {
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const { rich } = useI18n();
    if (!isDemoMode) { return null; }
    return (
        <p className="demo-search-note">
            <FlaskConical aria-hidden="true" />
            {rich('demo.searchNote', {}, { button: (text) => <button type="button" onClick={() => toggleSettingsDialog()}>{text}</button> })}
        </p>
    );
}
