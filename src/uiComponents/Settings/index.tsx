import { Accessibility, CircleAlert, Languages, CircleCheck, Eye, EyeOff, ExternalLink, FlaskConical, Grid3x3, KeySquare, LoaderCircle, Settings2, ShieldCheck, SlidersHorizontal, CirclePlay, History, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import './styles.scss';
import { getCustomTMDB } from '@/services/theMovieDbApi';

import { useAppDispatch, useAppSelector } from '@/hooks/redux';

import { useCalmMotion } from '@/hooks/useCalmMotion';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { registerToggleSettingsDialogHandler, unRegisterToggleSettingsDialogHandler } from '@/utils/actionsHander';
import { Link } from 'react-router-dom';
import { updateAPIKey, updateCalmMode, updateIsHomeFiltersEnabled, updateIsSeasonRatingsEnabled, updateIsYoutubeEnabled } from '../AppContainer/actionCreators';
import { selectAPIKey, selectIsDemoMode, selectIsHomeFiltersEnabled, selectIsSeasonRatingsEnabled, selectIsYoutubeEnabled } from '../AppContainer/selectors';
import { TMDB_KEY_HELP_URL, useDemoDate } from '../DemoMode/useDemo';
import LanguageMenu from '../LanguageMenu';
import { useI18n } from '@/i18n';
import { useRecentSearches } from '@/utils/recentSearches';
import { useKeyboardShortcutsEnabled } from '@/utils/keyboardShortcuts';

export default function Settings() {
    const dispatch = useAppDispatch();
    const { t, rich } = useI18n();

    const existingAPIKey = useAppSelector(selectAPIKey);
    const isYoutubeVideosEnabled = useAppSelector(selectIsYoutubeEnabled);
    const isHomeFiltersEnabled = useAppSelector(selectIsHomeFiltersEnabled);
    const isSeasonRatingsEnabled = useAppSelector(selectIsSeasonRatingsEnabled);
    const isDemoMode = useAppSelector(selectIsDemoMode);
    const recentSearches = useRecentSearches();
    const shortcuts = useKeyboardShortcutsEnabled();
    const demoDate = useDemoDate();

    const useVideoId = useId();
    const useHomeFilterId = useId();
    const useSeasonRatingsId = useId();
    const useCalmId = useId();
    const useRecentId = useId();
    const useShortcutsId = useId();
    const isCalm = useCalmMotion();

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error|null>(null);
    const [isSuccess, setIsSuccess] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [isKeyVisible, setIsKeyVisible] = useState(false);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    const apiKeyInputId = useId();
    const isLocallySaved = !!existingAPIKey;


    const settingsButtonRef = useRef<HTMLButtonElement>(null);

    function toggleSettingsDialog() {
        if (settingsButtonRef.current) {
            settingsButtonRef.current?.click();
        }
    }

    useEffect(() => {
        registerToggleSettingsDialogHandler(() => toggleSettingsDialog());
        return (() => { unRegisterToggleSettingsDialogHandler(); clearTimeout(closeTimerRef.current); })
    }, [])

    function onAPIKeyInputDoubleClick(evt: React.MouseEvent<HTMLInputElement>) {
        if (import.meta.env.DEV) {
            // In Development, Dynamically import the moviedbapi key and set the value of the input from the event
            import('@/config/apiKeys').then((apiKeysConfig) => {
                const apiKey = apiKeysConfig.movieDbApiKey;
                (evt.target as HTMLInputElement).value = apiKey;
            });
        }
    }

    function onClearClick() {
        dispatch(updateAPIKey(['']));
        localStorage.removeItem('tmdbApiKey');
        setIsSuccess(false);
        // Everything loaded so far came from the old key: start over (in demo mode, if this deployment has it)
        window.location.reload();
    }

    function onSubmitClick(evt: React.FormEvent<HTMLFormElement>) {
        evt.preventDefault?.();

        let apiKeyValue;

        const input = (evt.currentTarget as HTMLFormElement)?.elements?.namedItem('tmdbApiKey');
        if (input) {
            apiKeyValue = (input as HTMLInputElement).value.trim();
        }

        if (apiKeyValue) {
            setIsLoading(true);
            setError(null);
            setIsSuccess(false);
        } else {
            return;
        }

        // Use the GET configuration call to determine if the key is valid/working
        getCustomTMDB(apiKeyValue).configuration()
            .then((/*res*/) => {
                localStorage.setItem('tmdbApiKey', apiKeyValue);
                dispatch(updateAPIKey([apiKeyValue]));
                setIsSuccess(true);
                // Give the user a moment to see the confirmation, then start over with live data (the demo's pages are still loaded)
                clearTimeout(closeTimerRef.current);
                closeTimerRef.current = setTimeout(() => {
                    setIsOpen(false);
                    if (isDemoMode) { window.location.reload(); }
                }, 1200);
            })
            .catch((err) => {
                setError(err);
            })
            .finally(() => {
                setIsLoading(false);
            });
    }

    function onInteractOutside() {
        if (isSuccess) {
            setIsSuccess(false);
        }
    }

    function onOpenChange(open: boolean) {
        setIsOpen(open);
        if (!open) {
            clearTimeout(closeTimerRef.current);
            setIsSuccess(false);
            setError(null);
            setIsKeyVisible(false);
        }
    }

    function getErrorMessage(err: unknown) {
        const message = err instanceof Error ? err.message : '';
        if (/\b(401|403)\b/.test(message)) {
            return t('settings.key.rejected');
        }
        return t('settings.key.unreachable');
    }

    const onYoutubeEnabledChanged = useCallback((isChecked: boolean) => {
        dispatch(updateIsYoutubeEnabled([isChecked]));
    }, [dispatch]);

    const onHomeFiltersEnabledChanged = useCallback((isChecked: boolean) => {
        dispatch(updateIsHomeFiltersEnabled([isChecked]));
    }, [dispatch]);

    const onCalmChanged = useCallback((isChecked: boolean) => {
        dispatch(updateCalmMode([isChecked ? 'on' : 'off']));
    }, [dispatch]);

    const onSeasonRatingsEnabledChanged = useCallback((isChecked: boolean) => {
        dispatch(updateIsSeasonRatingsEnabled([isChecked]));
    }, [dispatch]);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                {/* px sizes: the app's 10px root font-size shrinks rem-based Tailwind sizes (h-12 renders 30px) */}
                <Button variant='outline' title={existingAPIKey ? t('settings.open') : isDemoMode ? t('settings.openDemo') : t('settings.openNeedsKey')} aria-label={t('settings.open')} ref={settingsButtonRef}
                    className='group relative inline-flex m-0 h-[44px] w-[44px] p-0 rounded-[10px] border-primary/45 bg-white/10 text-primary shadow-none hover:bg-white/20 hover:text-primary [&_svg]:w-[24px] [&_svg]:h-[24px]'>
                    <Settings2 className="transition-transform duration-500 ease-out group-hover:rotate-90" />
                    {!existingAPIKey && <span aria-hidden='true' data-testid='settings-no-key-dot' className='absolute top-[-4px] -end-[4px] h-[12px] w-[12px] rounded-full bg-destructive ring-2 ring-[#292b34]' />}
                </Button>
            </DialogTrigger>
            <DialogContent className='settings-dialog' onInteractOutside={onInteractOutside}>
                <DialogHeader className='settings-header'>
                    <span className='settings-header-icon' aria-hidden='true'><Settings2 /></span>
                    <div>
                        <DialogTitle className='settings-title'>{t('settings.title')}</DialogTitle>
                        <DialogDescription className='settings-subtitle'>
                            {t('settings.subtitle')}
                        </DialogDescription>
                    </div>
                </DialogHeader>

                <div className='settings-body'>
                    {isDemoMode && (
                        <section className='settings-card settings-demo' aria-label={t('demo.label')}>
                            <div className='settings-card-head'>
                                <span className='settings-card-icon' data-tone='experimental'><FlaskConical aria-hidden='true' /></span>
                                <h2>{t('settings.demo.title')}</h2>
                                <span className='settings-pill' data-state='beta'>{t('settings.demo.pill')}</span>
                            </div>
                            <p className='settings-text'>
                                {demoDate ? t('settings.demo.textDated', { date: demoDate }) : t('settings.demo.text')}
                            </p>
                            <p className='settings-text'>{t('settings.demo.addKey')}</p>
                        </section>
                    )}
                    <section className='settings-card' aria-label={t('settings.key.sectionLabel')}>
                        <div className='settings-card-head'>
                            <span className='settings-card-icon'><KeySquare aria-hidden='true' /></span>
                            <h2>{t('settings.key.title')}</h2>
                            <span className='settings-pill' data-state={isLocallySaved ? 'ok' : isDemoMode ? 'beta' : 'missing'}>
                                {isLocallySaved ? t('settings.key.saved') : isDemoMode ? t('settings.key.optional') : t('settings.key.needed')}
                            </span>
                        </div>
                        <p className='settings-text'>
                            {isDemoMode ? t('settings.key.introDemo') : t('settings.key.intro')}
                        </p>
                        {!isLocallySaved && (
                            <ol className='settings-steps'>
                                <li>{rich('settings.key.step1', {}, { link: (text) => <a className='settings-link' target="_blank" rel="noopener noreferrer" href="https://www.themoviedb.org/signup">{text}<ExternalLink aria-hidden='true' /></a> })}</li>
                                <li>{rich('settings.key.step2', {}, { strong: (text) => <strong>{text}</strong> })}</li>
                                <li>{rich('settings.key.step3', {}, { strong: (text) => <strong>{text}</strong> })}</li>
                            </ol>
                        )}
                        <p className='settings-text'>
                            <a className='settings-link' target="_blank" rel="noopener noreferrer" href={TMDB_KEY_HELP_URL}>
                                {t('settings.key.guide')}<ExternalLink aria-hidden='true' />
                            </a>
                        </p>
                        <form className="settings-key-form" onSubmit={onSubmitClick}>
                            <Label htmlFor={apiKeyInputId} className='sr-only'>{t('settings.key.title')}</Label>
                            <div className='settings-key-field'>
                                <Input id={apiKeyInputId} name="tmdbApiKey" autoComplete="off" spellCheck={false} aria-invalid={!!error} aria-describedby={error ? `${apiKeyInputId}-status` : undefined} onDoubleClick={onAPIKeyInputDoubleClick} disabled={!!isLocallySaved} type={isKeyVisible && !isLocallySaved ? 'text' : 'password'} placeholder={isLocallySaved ? t('settings.key.unchanged') : t('settings.key.placeholder')} />
                                {!isLocallySaved && (
                                    <button type="button" className='settings-key-toggle' onClick={() => setIsKeyVisible((v) => !v)} aria-pressed={isKeyVisible} aria-label={isKeyVisible ? t('settings.key.hide') : t('settings.key.show')}>
                                        {isKeyVisible ? <EyeOff aria-hidden='true' /> : <Eye aria-hidden='true' />}
                                    </button>
                                )}
                            </div>
                            <div className='settings-key-actions'>
                                <Button type="submit" disabled={isLoading || !!isLocallySaved}>{t('settings.key.submit')}
                                    {isLoading && <LoaderCircle className='animate-spin' />}
                                </Button>
                                <Button type="button" variant="destructive" disabled={!isLocallySaved} onClick={onClearClick}>{t('settings.key.remove')}</Button>
                            </div>
                        </form>
                        <div id={`${apiKeyInputId}-status`} role="status" aria-live="polite">
                            {error && <p className='settings-message' data-kind='error'><CircleAlert aria-hidden='true' />{getErrorMessage(error)}</p>}
                            {isSuccess && <p className='settings-message' data-kind='success'><CircleCheck aria-hidden='true' />{isDemoMode ? t('settings.key.successDemo') : t('settings.key.success')}</p>}
                        </div>
                        <p className='settings-note'>
                            <ShieldCheck aria-hidden='true' />
                            <span>{rich('settings.key.privacy', {}, { link: (text) => <Link className='settings-link' to="/tos" onClick={toggleSettingsDialog}>{text}</Link> })}</span>
                        </p>
                    </section>

                    <section className='settings-card' aria-label={t('settings.language.label')}>
                        <div className='settings-row settings-language'>
                            <span className='settings-card-icon'><Languages aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <span className='settings-row-title'>{t('settings.language.label')}</span>
                                <p>{rich('settings.language.help', {}, { link: (text) => <a className='settings-link' target="_blank" rel="noopener noreferrer" href="https://github.com/deuvarney/yet-another-tv-website/issues">{text}<ExternalLink aria-hidden='true' /></a> })}</p>
                            </div>
                            <LanguageMenu variant='field' />
                        </div>
                    </section>

                    <section className='settings-card' aria-label={t('settings.accessibility.label')}>
                        <div className='settings-row'>
                            <span className='settings-card-icon'><Accessibility aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useCalmId}>{t('settings.calm.title')}</Label>
                                <p id={`${useCalmId}-desc`}>{t('settings.calm.description')}</p>
                            </div>
                            <Switch id={useCalmId} aria-describedby={`${useCalmId}-desc`} checked={isCalm} onCheckedChange={onCalmChanged} />
                        </div>
                        <div className='settings-row'>
                            <span className='settings-card-icon'><Keyboard aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useShortcutsId}>{t('settings.shortcuts.title')}</Label>
                                <p id={`${useShortcutsId}-desc`}>{t('settings.shortcuts.description')}</p>
                            </div>
                            <Switch id={useShortcutsId} aria-describedby={`${useShortcutsId}-desc`} checked={shortcuts.enabled} onCheckedChange={shortcuts.setEnabled} />
                        </div>
                    </section>

                    <section className='settings-card' aria-label={t('settings.features.label')}>
                        <div className='settings-row'>
                            <span className='settings-card-icon'><CirclePlay aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useVideoId}>{t('settings.videos.title')}</Label>
                                <p id={`${useVideoId}-desc`}>
                                    {t('settings.videos.description')}
                                    <span className='settings-row-caution'>{t('settings.videos.caution')}</span>
                                </p>
                            </div>
                            <Switch id={useVideoId} aria-describedby={`${useVideoId}-desc`} checked={isYoutubeVideosEnabled} onCheckedChange={onYoutubeEnabledChanged} />
                        </div>
                        <div className='settings-row'>
                            <span className='settings-card-icon'><SlidersHorizontal aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useHomeFilterId}>{t('settings.homeFilters.title')}</Label>
                                <p id={`${useHomeFilterId}-desc`}>{t('settings.homeFilters.description')}</p>
                            </div>
                            <Switch id={useHomeFilterId} aria-describedby={`${useHomeFilterId}-desc`} checked={isHomeFiltersEnabled} onCheckedChange={onHomeFiltersEnabledChanged} />
                        </div>
                        <div className='settings-row'>
                            <span className='settings-card-icon' data-tone='experimental'><Grid3x3 aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useSeasonRatingsId}>{t('settings.ratings.title')} <span className='settings-pill' data-state='beta'>{t('settings.experimental')}</span></Label>
                                <p id={`${useSeasonRatingsId}-desc`}>{t('settings.ratings.description')}</p>
                            </div>
                            <Switch id={useSeasonRatingsId} aria-describedby={`${useSeasonRatingsId}-desc`} checked={isSeasonRatingsEnabled} onCheckedChange={onSeasonRatingsEnabledChanged} />
                        </div>
                        <div className='settings-row'>
                            <span className='settings-card-icon'><History aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useRecentId}>{t('settings.recent.title')}</Label>
                                <p id={`${useRecentId}-desc`}>{t('settings.recent.description')}</p>
                            </div>
                            <Switch id={useRecentId} aria-describedby={`${useRecentId}-desc`} checked={recentSearches.enabled} onCheckedChange={recentSearches.setEnabled} />
                        </div>
                    </section>
                </div>
            </DialogContent>
        </Dialog>
    );
}
