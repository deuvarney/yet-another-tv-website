import { useEffect, useRef, useState, type ComponentType, type RefObject } from 'react';
import { CalendarDays, ExternalLink, Keyboard, KeyRound, Languages, Leaf, Rocket, Sparkles, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CHANGELOG, entryFor, type ChangelogEntry, type HighlightIcon } from '@/utils/changelog';
import { APP_VERSION } from '@/utils/version';
import { formatLocale, useI18n } from '@/i18n';
import { fromIsoDate } from '@/utils/calendar';
import { hasUsedBefore, lastSeenVersion, shouldShowWhatsNew } from '@/utils/whatsNew';
import './styles.scss';

const ICONS: Record<HighlightIcon, ComponentType<{ 'aria-hidden'?: boolean | 'true' }>> = {
    calendar: CalendarDays, key: KeyRound, offline: WifiOff, languages: Languages, keyboard: Keyboard, calm: Leaf,
};

/**
 * The footer button for "What's new", and the dialog. The dialog opens by itself once after the site has been updated (or, for
 * the first release, for someone who had used the site before); the button opens it whenever you want.
 * Nothing here needs the network: the text is in the app, so it works in the demo and offline.
 */
export default function WhatsNew() {
    const { t } = useI18n();
    // Decided when the page first draws (not in an effect: no flash of the page without it, and no state set in an effect)
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(() => shouldShowWhatsNew({ lastSeen: lastSeenVersion.get(), current: APP_VERSION, hasEntry: !!entryFor(APP_VERSION), usedBefore: hasUsedBefore() }));
    const entry = entryFor(APP_VERSION) ?? CHANGELOG[0];

    // Recorded either way, so it is shown once, and a first visit is not "an update" later
    useEffect(() => {
        if (lastSeenVersion.get() !== APP_VERSION) { lastSeenVersion.set(APP_VERSION); }
    }, []);

    if (!entry) { return null; }
    return (
        <>
            <button ref={buttonRef} type="button" className="footer-action" onClick={() => setOpen(true)}>
                <Sparkles aria-hidden="true" />{t('whatsNew.open')}
            </button>
            <WhatsNewDialog open={open} onOpenChange={setOpen} entry={entry} returnFocusTo={buttonRef} />
        </>
    );
}

/** The highlights of one version, in the app's dialog design (the same as Settings and the shortcuts) */
export function WhatsNewDialog({ open, onOpenChange, entry, returnFocusTo }: { open: boolean; onOpenChange: (open: boolean) => void; entry: ChangelogEntry; returnFocusTo?: RefObject<HTMLElement | null> }) {
    const { t } = useI18n();
    const date = new Intl.DateTimeFormat(formatLocale(), { dateStyle: 'long' }).format(fromIsoDate(entry.date));
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            {/* Radix hands the focus back to a DialogTrigger only; the footer button is not one, so it is named here */}
            <DialogContent className="whatsnew-dialog" onCloseAutoFocus={(event) => { if (returnFocusTo?.current) { event.preventDefault(); returnFocusTo.current.focus(); } }}>
                <DialogHeader className="whatsnew-header">
                    <span className="whatsnew-header-icon" aria-hidden="true"><Rocket /></span>
                    <div>
                        <DialogTitle className="whatsnew-title">{t('whatsNew.title')}</DialogTitle>
                        <DialogDescription className="whatsnew-subtitle">{t('whatsNew.description', { version: entry.version, date })}</DialogDescription>
                    </div>
                </DialogHeader>
                {/* tabIndex: where it is taller than the screen it scrolls, and a scrolling area must be reachable with the keyboard */}
                <div className="whatsnew-body" tabIndex={0}>
                    <ul className="whatsnew-list">
                        {entry.highlights.map(({ icon, title, text }) => {
                            const Icon = ICONS[icon];
                            return (
                                <li key={title} className="whatsnew-item">
                                    <span className="whatsnew-item-icon" aria-hidden="true"><Icon aria-hidden="true" /></span>
                                    <div>
                                        <h3 className="whatsnew-item-title">{t(title)}</h3>
                                        <p className="whatsnew-item-text">{t(text)}</p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>
                <div className="whatsnew-footer">
                    <a className="whatsnew-link" target="_blank" rel="noopener noreferrer" href="https://github.com/deuvarney/yet-another-tv-website/blob/main/CHANGELOG.md">
                        {t('whatsNew.changelog')}<ExternalLink aria-hidden="true" />
                    </a>
                    <Button className="h-11 px-6 text-[15px] font-bold" onClick={() => onOpenChange(false)}>{t('whatsNew.close')}</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
