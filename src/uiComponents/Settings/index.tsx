import { CircleAlert, CircleCheck, Eye, EyeOff, ExternalLink, FlaskConical, KeySquare, LoaderCircle, Settings2, ShieldCheck, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import './styles.scss';
import { getCustomTMDB } from '@/services/theMovieDbApi';

import { useAppDispatch, useAppSelector } from '@/hooks/redux';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { registerToggleSettingsDialogHandler, unRegisterToggleSettingsDialogHandler } from '@/utils/actionsHander';
import { Link } from 'react-router-dom';
import { updateAPIKey, updateIsHomeFiltersEnabled, updateIsYoutubeEnabled } from '../AppContainer/actionCreators';
import { selectAPIKey, selectIsHomeFiltersEnabled, selectIsYoutubeEnabled } from '../AppContainer/selectors';

export default function Settings() {    
    const dispatch = useAppDispatch();

    const existingAPIKey = useAppSelector(selectAPIKey);
    const isYoutubeVideosEnabled = useAppSelector(selectIsYoutubeEnabled);
    const isHomeFiltersEnabled = useAppSelector(selectIsHomeFiltersEnabled);

    const useVideoId = useId();
    const useHomeFilterId = useId();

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
        if (process.env.NODE_ENV === 'development') {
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
                // Give the user a moment to see the confirmation, then get out of the way
                clearTimeout(closeTimerRef.current);
                closeTimerRef.current = setTimeout(() => setIsOpen(false), 1200);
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
            return 'TMDB rejected that key. Double-check it and try again.';
        }
        return 'Could not reach TMDB. Check your connection and try again.';
    }

    const onYoutubeEnabledChanged = useCallback((isChecked: boolean) => {
        dispatch(updateIsYoutubeEnabled([isChecked]));
    }, [dispatch]);

    const onHomeFiltersEnabledChanged = useCallback((isChecked: boolean) => {
        dispatch(updateIsHomeFiltersEnabled([isChecked]));
    }, [dispatch]);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                {/* px sizes: the app's 10px root font-size shrinks rem-based Tailwind sizes (h-12 renders 30px) */}
                <Button variant='outline' title={existingAPIKey ? 'Open Settings' : 'Open Settings (API key needed)'} aria-label='Open Settings' ref={settingsButtonRef}
                    className='group relative inline-flex m-0 h-[44px] w-[44px] p-0 rounded-[10px] border-primary/45 bg-white/10 text-primary shadow-none hover:bg-white/20 hover:text-primary [&_svg]:w-[24px] [&_svg]:h-[24px]'>
                    <Settings2 className="transition-transform duration-500 ease-out group-hover:rotate-90" />
                    {!existingAPIKey && <span aria-hidden='true' data-testid='settings-no-key-dot' className='absolute top-[-4px] right-[-4px] h-[12px] w-[12px] rounded-full bg-destructive ring-2 ring-[#292b34]' />}
                </Button>
            </DialogTrigger>
            <DialogContent className='settings-dialog' onInteractOutside={onInteractOutside}>
                <DialogHeader className='settings-header'>
                    <span className='settings-header-icon' aria-hidden='true'><Settings2 /></span>
                    <div>
                        <DialogTitle className='settings-title'>Settings</DialogTitle>
                        <DialogDescription className='settings-subtitle'>
                            Your key and preferences are saved in this browser only.
                        </DialogDescription>
                    </div>
                </DialogHeader>

                <div className='settings-body'>
                    <section className='settings-card' aria-label='API key'>
                        <div className='settings-card-head'>
                            <span className='settings-card-icon'><KeySquare aria-hidden='true' /></span>
                            <h2>TMDB API Key</h2>
                            <span className='settings-pill' data-state={isLocallySaved ? 'ok' : 'missing'}>
                                {isLocallySaved ? 'Key saved' : 'Key needed'}
                            </span>
                        </div>
                        <p className='settings-text'>
                            A TMDB API key is required to load shows.{' '}
                            <a className='settings-link' target="_blank" rel="noopener noreferrer" href="https://developer.themoviedb.org/v4/docs/getting-started">
                                How to get one<ExternalLink aria-hidden='true' />
                            </a>
                        </p>
                        <form className="settings-key-form" onSubmit={onSubmitClick}>
                            <Label htmlFor={apiKeyInputId} className='sr-only'>TMDB API Key</Label>
                            <div className='settings-key-field'>
                                <Input id={apiKeyInputId} name="tmdbApiKey" autoComplete="off" spellCheck={false} aria-invalid={!!error} aria-describedby={error ? `${apiKeyInputId}-status` : undefined} onDoubleClick={onAPIKeyInputDoubleClick} disabled={!!isLocallySaved} type={isKeyVisible && !isLocallySaved ? 'text' : 'password'} placeholder={isLocallySaved ? '(Unchanged)' : "Paste your TMDB API key"} />
                                {!isLocallySaved && (
                                    <button type="button" className='settings-key-toggle' onClick={() => setIsKeyVisible((v) => !v)} aria-pressed={isKeyVisible} aria-label={isKeyVisible ? 'Hide key' : 'Show key'}>
                                        {isKeyVisible ? <EyeOff aria-hidden='true' /> : <Eye aria-hidden='true' />}
                                    </button>
                                )}
                            </div>
                            <div className='settings-key-actions'>
                                <Button type="submit" disabled={isLoading || !!isLocallySaved}>Submit
                                    {isLoading && <LoaderCircle className='animate-spin' />}
                                </Button>
                                <Button type="button" variant="destructive" disabled={!isLocallySaved} onClick={onClearClick}>Remove</Button>
                            </div>
                        </form>
                        <div id={`${apiKeyInputId}-status`} role="status" aria-live="polite">
                            {error && <p className='settings-message' data-kind='error'><CircleAlert aria-hidden='true' />{getErrorMessage(error)}</p>}
                            {isSuccess && <p className='settings-message' data-kind='success'><CircleCheck aria-hidden='true' />Success! Your key has been saved.</p>}
                        </div>
                        <p className='settings-note'>
                            <ShieldCheck aria-hidden='true' />
                            <span>Your key is never sent to our server. <Link className='settings-link' to="/tos" onClick={toggleSettingsDialog}>Read the usage policy</Link></span>
                        </p>
                    </section>

                    <section className='settings-card' aria-label='Features'>
                        <div className='settings-row'>
                            <span className='settings-card-icon'><Youtube aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useVideoId}>Trailers &amp; videos</Label>
                                <p id={`${useVideoId}-desc`}>Show trailers and clips on season and episode pages, played in YouTube's player. Nothing loads from YouTube until you open a video, but playing one may set YouTube (Google) cookies.</p>
                            </div>
                            <Switch id={useVideoId} aria-describedby={`${useVideoId}-desc`} checked={isYoutubeVideosEnabled} onCheckedChange={onYoutubeEnabledChanged} />
                        </div>
                        <div className='settings-row'>
                            <span className='settings-card-icon' data-tone='experimental'><FlaskConical aria-hidden='true' /></span>
                            <div className='settings-row-text'>
                                <Label className='settings-row-title' htmlFor={useHomeFilterId}>Home filters <span className='settings-pill' data-state='beta'>Experimental</span></Label>
                                <p id={`${useHomeFilterId}-desc`}>Filter the home page by origin country, language and genre. Still in development, so some visual quirks may appear.</p>
                            </div>
                            <Switch id={useHomeFilterId} aria-describedby={`${useHomeFilterId}-desc`} checked={isHomeFiltersEnabled} onCheckedChange={onHomeFiltersEnabledChanged} />
                        </div>
                    </section>
                </div>
            </DialogContent>
        </Dialog>
    );
}
