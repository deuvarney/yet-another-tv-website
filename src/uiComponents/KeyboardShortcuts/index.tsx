import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Keyboard } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useI18n, type MessageKey } from '@/i18n';
import { actionFor, isTypingTarget, OVERLAY_SELECTOR, SEQUENCE_MS, SHORTCUTS, useKeyboardShortcutsEnabled } from '@/utils/keyboardShortcuts';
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
            <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
                <DialogContent className="shortcuts-dialog">
                    <DialogHeader>
                        <DialogTitle>{t('shortcuts.title')}</DialogTitle>
                        <DialogDescription>{enabled ? t('shortcuts.description') : t('shortcuts.disabled')}</DialogDescription>
                    </DialogHeader>
                    <dl className="shortcuts-list">
                        {SHORTCUTS.map(({ action, keys }) => (
                            <div key={action} className="shortcuts-row">
                                <dt>
                                    {keys.map((key, index) => (
                                        <span key={key + index}>{index > 0 && <span className="shortcuts-then">{t('shortcuts.then')}</span>}<kbd>{key}</kbd></span>
                                    ))}
                                </dt>
                                <dd>{t(`shortcuts.${action}` as MessageKey)}</dd>
                            </div>
                        ))}
                    </dl>
                </DialogContent>
            </Dialog>
        </>
    );
}
