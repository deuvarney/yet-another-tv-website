import { BrowserRouter as Router, Route, Routes, Link, useLocation, useNavigationType, useParams, useSearchParams } from 'react-router-dom';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { DEFAULT_DESCRIPTION } from '@/config/siteMeta';

import SearchMovieContainer from '../SearchContainer';
import './styles.scss';
import Settings from '../Settings';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toggleSettingsDialog } from '@/utils/actionsHander';
// Each page is its own chunk so the first visit only downloads the page it lands on
const PopularTvShowsContainer = lazy(() => import('../PopularTvShowsContainer'));
const TVSeasonsContainer = lazy(() => import('../TVShowContainer'));
const TVSeasonContainer = lazy(() => import('../TVEpisodeContainer'));
const TVSeasonOverviewContainer = lazy(() => import('../TVSeasonOverviewContainer'));
const SearchListContainer = lazy(() => import('../SearchListContainer'));
const TermsOfServiceContainer = lazy(() => import('../TermsOfServiceContainer'));

function PageLoading() {
    return (
        <div role="status" aria-live="polite" className="w-full py-24 text-center text-[18px] text-muted-foreground">
            Loading…
        </div>
    );
}

import YATWLogo from '@/assets/yatwLogo';
import { hasSavedAPIKey, loadApplicationSettings, loadDemoMode } from './actionCreators';
import { useApplyCalmMotion } from '@/hooks/useCalmMotion';
import { selectAPIKey, selectDemoState, selectIsInitialStateLoaded } from './selectors';
import { DemoBanner, DemoMissNotice, DemoPill } from '../DemoMode';
import basePath from '@/config/basePath';
import { OfflineNotice, UpdateNotice } from '../Pwa';

const WrappedTVSeasonsContainer = (/* props*/) => {
    const { showId = '0' } = useParams();
    return <TVSeasonsContainer showId={parseInt(showId)} />;
};

const WrappedTVSeasonEpisodeContainer = (/* props*/) => {
    const { showId = '', seasonNumber = '0', episodeNumber = '1' } = useParams();
    return <TVSeasonContainer showId={showId} seasonNumber={parseInt(seasonNumber)} episodeNumber={parseInt(episodeNumber)} />;
};


const WrappedTVSeasonContainer = (/* props*/) => {
    const { showId = '', seasonNumber = '0' } = useParams();
    return <TVSeasonOverviewContainer showId={showId} seasonNumber={parseInt(seasonNumber)} />;
};

const WrappedSearchShowContainer = (/* props */) => {
    const [paramsz] = useSearchParams();
    return <SearchListContainer query={paramsz.get('q') || ''} />
}


// Sizes use px because the app sets `html { font-size: 10px }`, which shrinks Tailwind's rem-based text sizes
function NoAPIKeyMessage() {
    return (
        <div className='w-full h-full fixed top-0 content-center shadow-xl pointer-events-none'>
            <Card role="region" aria-labelledby="no-api-key-title" className="m-auto w-[90%] md:w-[640px] pointer-events-auto text-[17px] leading-relaxed">
                <CardHeader>
                    <CardTitle id="no-api-key-title" role="heading" aria-level={1} className='text-[28px] leading-tight!'>TMDB API Key Not Found</CardTitle>
                    <CardDescription className='text-[18px]'>In order to use this application, you must provide a TMDB API key in the settings menu.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Note: This key is not shared to the server and is only used to make requests to the TMDB API through your browser. For details, read the <Link className="underline" to='/tos'>usage policy</Link>.</p>
                </CardContent>
                <CardFooter className="flex justify-center">
                    <Button className='font-bold text-[18px] h-11 px-6' onClick={() => { toggleSettingsDialog() }}>Add API Key</Button>
                </CardFooter>
            </Card>
        </div>
    );
}

function NoAPIKeyMessageRoutes() {
    return (
        <Routes>
            <Route path="/tos" element={<TermsOfServiceContainer />} />
            <Route path="*" element={<NoAPIKeyMessage />} />
        </Routes>
    )
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/show/:showId" element={<WrappedTVSeasonsContainer />} />
            <Route path="/show/:showId/season/:seasonNumber" element={<WrappedTVSeasonContainer />} />
            <Route path="/show/:showId/season/:seasonNumber/episode/:episodeNumber" element={<WrappedTVSeasonEpisodeContainer />} />
            <Route path="/search" element={<WrappedSearchShowContainer />} />
            <Route path="/tos" element={<TermsOfServiceContainer />} />
            <Route path="*" element={<PopularTvShowsContainer />} />
        </Routes>
    )
}

/**
 * Opening a page starts at its top (the window keeps its scroll position across route changes otherwise). Switching between
 * episodes of one season, and back/forward navigation, are left alone.
 */
function ScrollToTop() {
    const { pathname } = useLocation();
    const navigationType = useNavigationType();
    const pageKey = pathname.replace(/\/episode\/\d+\/?$/, '');
    const previousPageKey = useRef(pageKey);

    useLayoutEffect(() => {
        if (previousPageKey.current === pageKey) { return; }
        previousPageKey.current = pageKey;
        if (navigationType !== 'POP') { window.scrollTo(0, 0); }
    }, [pageKey, navigationType]);

    return null;
}

interface AppContainerContentProps {
    apiKey: string;
    // Whether there is anything to show: the visitor's own key, or the bundled demo data
    hasData: boolean;
    isResolvingMode: boolean;
}

function AppContainerContent(props: AppContainerContentProps) {

    const location = useLocation();
    const isTOSPage = location.pathname === '/tos';
    const showSearchBar = !isTOSPage;
    const { hasData, isResolvingMode } = props;

    // The sticky side panels and toolbars sit just below the header, whatever height it has (taller on phones)
    useEffect(() => {
        const header = document.querySelector<HTMLElement>('.app-header');
        if (!header) { return; }
        const setHeight = () => document.documentElement.style.setProperty('--app-header-height', `${header.offsetHeight}px`);
        setHeight();
        const observer = new ResizeObserver(setHeight);
        observer.observe(header);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="AppContainer">
            <ScrollToTop />
            <DemoBanner expected={isResolvingMode && !hasSavedAPIKey()} />
            <header className="app-header">
                <Link aria-label="Home" className='app-header-logo' to="/"><YATWLogo className='h-12 pt-1' /></Link>
                {
                    !!showSearchBar &&
                    <nav className="app-header-search">
                        <SearchMovieContainer enabled={hasData} />
                    </nav>
                }
                <div className="app-header-actions"><DemoPill /><Settings /></div>
            </header>

            <main className="main">
                <HelmetProvider>
                    {/* Pages that have their own description override this one */}
                    <Helmet><meta name="description" content={DEFAULT_DESCRIPTION} /></Helmet>
                    <Suspense fallback={<PageLoading />}>
                        {isResolvingMode ? <PageLoading /> : hasData ? <AppRoutes /> : <NoAPIKeyMessageRoutes />}
                    </Suspense>
                </HelmetProvider>
                <DemoMissNotice />
            </main>
            <footer className="footer">
                <p className="footer-text">This product uses the TMDB API but is not endorsed or certified by <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="underline">TMDB</a>.</p>
            </footer>
            <OfflineNotice />
            {/* The service worker only exists in a production build */}
            {import.meta.env.PROD && <UpdateNotice />}
        </div>
    );
}

function App() {

    const apiKey = useAppSelector(selectAPIKey);
    const isInitialLoaded = useAppSelector(selectIsInitialStateLoaded);
    const demoState = useAppSelector(selectDemoState);
    const dispatch = useAppDispatch();
    useApplyCalmMotion();

    // index.html carries a description for crawlers that do not run the app; from here on Helmet owns it (one tag, per page)
    useEffect(() => {
        document.querySelectorAll('meta[data-static-meta]').forEach((tag) => tag.remove());
    }, []);

    useEffect(() => {
        dispatch(loadApplicationSettings());
    }, [dispatch]);

    // No key of their own: fall back to the demo snapshot (if this deployment has one)
    useEffect(() => {
        if (isInitialLoaded && !apiKey) {
            dispatch(loadDemoMode());
        }
    }, [dispatch, isInitialLoaded, apiKey]);

    // Settings are read in an effect, so until then we can't tell "no key" from "key not loaded yet"
    const isResolvingMode = !isInitialLoaded || (!apiKey && (demoState === 'idle' || demoState === 'loading'));
    const hasData = !!apiKey || demoState === 'ready';

    return (
        <Router basename={basePath()}>
            <AppContainerContent apiKey={apiKey} hasData={hasData} isResolvingMode={isResolvingMode} />
        </Router>
    );
}

export default App;
