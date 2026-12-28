import { createLocalStore } from './localStore';

export type ShortcutAction = 'search' | 'help' | 'home' | 'calendar' | 'previous' | 'next';

export type ShortcutGroup = 'general' | 'navigate';

/** What the help dialog lists: the keys (one entry per key press, in order), what they do and which card they sit in. Messages are `shortcuts.<action>` and `shortcuts.group.<group>`. */
export const SHORTCUTS: ReadonlyArray<{ action: ShortcutAction; group: ShortcutGroup; keys: readonly string[] }> = [
    { action: 'search', group: 'general', keys: ['/'] },
    { action: 'help', group: 'general', keys: ['?'] },
    { action: 'home', group: 'navigate', keys: ['g', 'h'] },
    { action: 'calendar', group: 'navigate', keys: ['g', 'c'] },
    { action: 'previous', group: 'navigate', keys: ['['] },
    { action: 'next', group: 'navigate', keys: [']'] },
];

/** The cards of the help dialog, in order */
export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = ['general', 'navigate'];

/** How long `g` waits for the key after it ("g h") */
export const SEQUENCE_MS = 1000;

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date', 'datetime-local', 'month', 'time', 'week', '']);

/** A place where letters are being typed: shortcuts must leave the keys alone */
export function isTypingTarget(target: EventTarget | null): boolean {
    const element = target as HTMLElement | null;
    if (!element || typeof element.tagName !== 'string') { return false; }
    const tag = element.tagName.toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT') { return true; }
    if (tag === 'INPUT') { return TEXT_INPUT_TYPES.has(((element as HTMLInputElement).type || '').toLowerCase()); }
    return element.isContentEditable === true || element.getAttribute?.('role') === 'textbox';
}

/** Open dialogs, menus and lists own the keyboard while they are up (Radix handles their keys, and typeahead uses the letters) */
export const OVERLAY_SELECTOR = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

interface KeyInput { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }

/**
 * Which action a key press means. `pending` is the first key of a two-key shortcut that was just pressed ('g'), and the result says
 * what is pending afterwards. Keys with Ctrl, Cmd or Alt are the browser's and never match.
 */
export function actionFor(event: KeyInput, pending: string | null): { action?: ShortcutAction; pending: string | null } {
    if (event.ctrlKey || event.metaKey || event.altKey) { return { pending: null }; }
    if (pending === 'g') {
        if (event.key === 'h') { return { action: 'home', pending: null }; }
        if (event.key === 'c') { return { action: 'calendar', pending: null }; }
        return { pending: event.key === 'g' ? 'g' : null };
    }
    switch (event.key) {
        case '/': return { action: 'search', pending: null };
        case '?': return { action: 'help', pending: null };
        case '[': return { action: 'previous', pending: null };
        case ']': return { action: 'next', pending: null };
        case 'g': return { pending: 'g' };
        default: return { pending: null };
    }
}

/** On unless turned off in Settings: a stored '0' is off (like the other settings). Single-key shortcuts must be switchable off (WCAG 2.1.4). */
const enabledFlag = createLocalStore<boolean>('keyboardShortcutsEnabled', (parsed) => parsed !== 0 && parsed !== false, true, (on) => (on ? 1 : 0));

export function useKeyboardShortcutsEnabled() {
    return { enabled: enabledFlag.use(), setEnabled: enabledFlag.set };
}
