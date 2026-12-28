import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Info, Keyboard, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useI18n, type MessageKey } from '@/i18n';
import { actionFor, isTypingTarget, OVERLAY_SELECTOR, SEQUENCE_MS, SHORTCUT_GROUPS, SHORTCUTS, useKeyboardShortcutsEnabled } from '@/utils/keyboardShortcuts';
import './styles.scss';

/** The footer button for the list of shortcuts, the keys themselves, and the dialog that lists them */
export default function KeyboardShortcuts() {
    const { t } = useI18n();
    const navigate = useNavigate();
    const { enabled } = useKeyboardShortcutsEnabled();
    const [helpOpen, setHelpOpen] = useState(false);
    const pendingRef = useRef<string | null>(null);

    useEffect(() => {
        if (!enabled) { return; }
        let timer: ReturnType<typeof setTimeout> | undefined;
        const onKeyDown = (event: KeyboardEvent) => {
            // Not while typing, not while a dialog or menu is up, and not for a key something else already used
            if (event.defaultPrevented || event.repeat || isTypingTarget(event.target) || document.querySelector(OVERLAY_SELECTOR)) { pendingRef.current = null; return; }
            const result = actionFor(event, pendingRef.current);
            pendingRef.current = result.pending;
            clearTimeout(timer);
            if (result.pending) { timer = setTimeout(() => { pendingRef.current = null; }, SEQUENCE_MS); }
            switch (result.action) {
                case 'search': {
                    const field = document.querySelector<HTMLInputElement>('input[type="search"]:not(:disabled)');
                    if (field) { event.preventDefault(); field.focus(); field.select(); }
                    break;
                }
                case 'help': event.preventDefault(); setHelpOpen(true); break;
                case 'home': event.preventDefault(); navigate('/'); break;
                case 'calendar': event.preventDefault(); navigate('/calendar'); break;
                // The pager's own links, so the target is always what the page shows (and nothing happens outside an episode page)
                case 'previous': document.querySelector<HTMLAnchorElement>('.episode-pager-prev')?.click(); break;
                case 'next': document.querySelector<HTMLAnchorElement>('.episode-pager-next')?.click(); break;
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => { document.removeEventListener('keydown', onKeyDown); clearTimeout(timer); };
    }, [enabled, navigate]);

    return (
        <>
            <button type="button" className="footer-action footer-action-keyboard" onClick={() => setHelpOpen(true)}>
                <Keyboard aria-hidden="true" />{t('shortcuts.open')}
            </button>
            <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} enabled={enabled} />
        </>
    );
}

const GROUP_ICONS = { general: Sparkles, navigate: Compass } as const;

/** The list of shortcuts, in the app's dialog design (the same as Settings: icon tile, gradient header, cards on a dark panel) */
export function ShortcutsDialog({ open, onOpenChange, enabled }: { open: boolean; onOpenChange: (open: boolean) => void; enabled: boolean }) {
    const { t } = useI18n();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="shortcuts-dialog">
                <DialogHeader className="shortcuts-header">
                    <span className="shortcuts-header-icon" aria-hidden="true"><Keyboard /></span>
                    <div>
                        <DialogTitle className="shortcuts-title">{t('shortcuts.title')}</DialogTitle>
                        <DialogDescription className="shortcuts-subtitle">{t('shortcuts.description')}</DialogDescription>
                    </div>
                </DialogHeader>
                {/* tabIndex: where it is taller than the screen it scrolls, and a scrolling area must be reachable with the keyboard */}
                <div className="shortcuts-body" tabIndex={0}>
                    {!enabled && <p className="shortcuts-off" role="note"><Info aria-hidden="true" />{t('shortcuts.disabled')}</p>}
                    {SHORTCUT_GROUPS.map((group) => {
                        const Icon = GROUP_ICONS[group];
                        const headingId = `shortcuts-group-${group}`;
                        return (
                            <section key={group} className="shortcuts-card" aria-labelledby={headingId}>
                                <h3 id={headingId} className="shortcuts-card-title">
                                    <span className="shortcuts-card-icon" aria-hidden="true"><Icon /></span>
                                    {t(`shortcuts.group.${group}` as MessageKey)}
                                </h3>
                                <dl className="shortcuts-list">
                                    {SHORTCUTS.filter((shortcut) => shortcut.group === group).map(({ action, keys }) => (
                                        <div key={action} className="shortcuts-row">
                                            <dt>
                                                {keys.map((key, index) => (
                                                    <span key={key + index} className="shortcuts-key">
                                                        {index > 0 && <span className="shortcuts-then">{t('shortcuts.then')}</span>}
                                                        <kbd>{key}</kbd>
                                                    </span>
                                                ))}
                                            </dt>
                                            <dd>{t(`shortcuts.${action}` as MessageKey)}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>
                        );
                    })}
                </div>
            </DialogContent>
        </Dialog>
    );
}
