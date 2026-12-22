import { Bug, KeySquare, LoaderCircle, MessageCircleQuestion, Settings2, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { getCustomTMDB } from '@/services/theMovieDbApi';

import { useAppDispatch, useAppSelector } from '@/hooks/redux';

import { Label } from '@/components/ui/label';
import { UpdatedCheckbox } from '@/components/ui/checkbox';
import { registerToggleSettingsDialogHandler, unRegisterToggleSettingsDialogHandler } from '@/utils/actionsHander';
import { Link } from 'react-router-dom';
import { updateAPIKey, updateIsHomeFiltersEnabled, updateIsYoutubeEnabled } from '../AppContainer/actionCreators';
import { selectAPIKey, selectIsHomeFiltersEnabled, selectIsYoutubeEnabled } from '../AppContainer/selectors';
import { Tooltip, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { TooltipTrigger } from '@radix-ui/react-tooltip';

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
    const apiKeyInputId = useId();
    const [isLocallySaved, setIsLocallySaved] = useState(!!existingAPIKey);


    const settingsButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (existingAPIKey && !isLocallySaved) {
            setIsLocallySaved(true);
        } else if (!existingAPIKey && isLocallySaved) {
            setIsLocallySaved(false);
        }
    }, [existingAPIKey])

    function toggleSettingsDialog() {
        if (settingsButtonRef.current) {
            settingsButtonRef.current?.click();
        }
    }

    useEffect(() => {
        registerToggleSettingsDialogHandler(() => toggleSettingsDialog());
        return (() => { unRegisterToggleSettingsDialogHandler(); })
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

        if ((evt.target as HTMLFormElement)?.elements) {
            const [input] = (evt.target as HTMLFormElement).elements;
            apiKeyValue = (input as HTMLInputElement).value;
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
                setTimeout(() => setIsOpen(false), 1200);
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
            setIsSuccess(false);
            setError(null);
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
        <TooltipProvider delayDuration={250}>

            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogTrigger asChild>
                    {/* px sizes: the app's 10px root font-size shrinks rem-based Tailwind sizes (h-12 renders 30px) */}
                    <Button variant='outline' title={existingAPIKey ? 'Open Settings' : 'Open Settings (API key needed)'} aria-label='Open Settings' ref={settingsButtonRef}
                        className='relative inline-flex float-right m-2 mb-0 h-[44px] w-[44px] p-0 rounded-[10px] border-primary/45 bg-white/10 text-primary shadow-none hover:bg-white/20 hover:text-primary [&_svg]:w-[24px] [&_svg]:h-[24px]'>
                        <Settings2 />
                        {!existingAPIKey && <span aria-hidden='true' data-testid='settings-no-key-dot' className='absolute -top-[4px] -right-[4px] h-[12px] w-[12px] rounded-full bg-destructive ring-2 ring-[#292b34]' />}
                    </Button>
                </DialogTrigger>
                <DialogContent className='w-5/6 min-h-96 max-w-none md:max-w-fit shadow-inner text-xl' onInteractOutside={onInteractOutside}>
                    <DialogHeader>
                        <DialogTitle className='text-3xl text-foreground font-bold'>Settings

                        </DialogTitle>
                        <DialogDescription className='sr-only'>
                            Manage your TMDB API key and optional features
                        </DialogDescription>
                    </DialogHeader>
                    <section className='bg-muted p-4 shadow-md text-foreground'>
                        <div className='flex'>
                            <KeySquare />
                            <h2 className='ml-2 inline text-2xl pb-4'>TMDB API Key</h2>
                        </div>
                        <div className='mb-4'>
                            <p>In order to use this application, you must have a valid TMDB API Key.</p>
                            <p>You can find instructions on how to get one <a className='underline text-primary' target="_blank" rel="noopener noreferrer" href="https://developer.themoviedb.org/v4/docs/getting-started">here</a>.</p>
                            <p className='text-lg text-muted-foreground'>Note: Your key is not sent to the server and will persist in your browser. For detailed information, please read the usage policy <Link className='underline text-primary' to="/tos" onClick={toggleSettingsDialog}>here</Link></p>
                        </div>
                        <form className="flex w-full max-w-lg items-center space-x-2" onSubmit={onSubmitClick}>
                            <Label htmlFor={apiKeyInputId} className='sr-only'>TMDB API Key</Label>
                            <Input id={apiKeyInputId} name="tmdbApiKey" autoComplete="off" spellCheck={false} aria-invalid={!!error} aria-describedby={error ? `${apiKeyInputId}-status` : undefined} onDoubleClick={onAPIKeyInputDoubleClick} disabled={!!isLocallySaved} type="password" placeholder={isLocallySaved ? '(Unchanged)' : "TMDB API Key"} />
                            <Button type="submit" disabled={isLoading || !!isLocallySaved}>Submit
                                {isLoading && <LoaderCircle className='animate-spin' />}
                            </Button>
                            <Button type="button" variant="destructive" disabled={!isLocallySaved} onClick={onClearClick}>Remove</Button>
                        </form>
                        <div id={`${apiKeyInputId}-status`} role="status" aria-live="polite" className='mt-2'>
                            {error && <p className='text-red-600'>{getErrorMessage(error)}</p>}
                            {isSuccess && <p className='text-green-600'>Success! Your key has been saved.</p>}
                        </div>
                    </section>
                    <section className='bg-muted p-4 shadow-md text-foreground'>
                        <div className='flex'>

                            <Youtube />
                            <h2 className='ml-2 inline text-2xl pb-4'>Youtube Integration</h2>
                        </div>
                        <div className='flex items-center'>
                            <Label className="mr-2 text-xl" htmlFor={useVideoId}>Enable Videos</Label>
                            <UpdatedCheckbox id={useVideoId} defaultChecked={isYoutubeVideosEnabled} onCheckedChange={onYoutubeEnabledChanged} />
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    {/* TODO: Figure out touchscreen solution */}
                                    <MessageCircleQuestion tabIndex={0} className='text-muted-foreground ml-4' />
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className='text-xl'>Enabling this feature will allow you to view the trailer for a movie or tv show in the video player</p>
                                    <p className='text-lg text-muted-foreground'>Note: Enabling this may introduce cookies to your browser from Youtube (and its affiliates)</p>
                                </TooltipContent>
                            </Tooltip>

                        </div>
                    </section>

                    <section className='bg-background p-4 shadow-md text-foreground'>
                        <div className='flex'>

                            <Bug />
                            <h2 className='ml-2 inline text-2xl pb-4'>Development/Experiments</h2>
                        </div>
                        <div className='flex items-center'>
                            <Label className="mr-2 text-xl" htmlFor={useHomeFilterId}>Enable Home Filters</Label>
                            <UpdatedCheckbox id={useHomeFilterId} defaultChecked={isHomeFiltersEnabled} onCheckedChange={onHomeFiltersEnabledChanged} />
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    {/* TODO: Figure out touchscreen solution */}
                                    <MessageCircleQuestion tabIndex={0} className='text-muted-foreground ml-4'/>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className='text-xl'>Enabling this feature will allow you to filter items on the homepage</p>
                                    <p className='text-lg text-muted-foreground'>Note: Implementation is not complete and visual anomaliies may occur</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                    </section>
                    {/* <DialogFooter>
                                <Button type="submit">Confirm</Button>
                            </DialogFooter> */}
                </DialogContent>
            </Dialog>
        </TooltipProvider>
    );
}