import { describe, expect, it } from 'vitest';
import { actionFor, isTypingTarget } from './keyboardShortcuts';

const press = (key: string, extra: object = {}) => ({ key, ...extra });

describe('keyboard shortcuts', () => {
    it('maps the single keys', () => {
        expect(actionFor(press('/'), null).action).toBe('search');
        expect(actionFor(press('?'), null).action).toBe('help');
        expect(actionFor(press('['), null).action).toBe('previous');
        expect(actionFor(press(']'), null).action).toBe('next');
    });
    it('goes home on "g" then "h", and only then', () => {
        const first = actionFor(press('g'), null);
        expect(first).toEqual({ pending: 'g' });
        expect(actionFor(press('h'), first.pending)).toEqual({ action: 'home', pending: null });
        expect(actionFor(press('h'), null).action).toBeUndefined();
        // Another key after "g" cancels it, and "g" again starts over
        expect(actionFor(press('x'), 'g')).toEqual({ pending: null });
        expect(actionFor(press('g'), 'g')).toEqual({ pending: 'g' });
        // "g" then a shortcut key does not also run that shortcut
        expect(actionFor(press('/'), 'g').action).toBeUndefined();
    });
    it('opens the calendar on "g" then "c"', () => {
        expect(actionFor(press('c'), 'g')).toEqual({ action: 'calendar', pending: null });
        expect(actionFor(press('c'), null).action).toBeUndefined();
    });
    it('leaves the browser\'s own combinations alone', () => {
        for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
            expect(actionFor(press('/', { [modifier]: true }), null)).toEqual({ pending: null });
            expect(actionFor(press('h', { [modifier]: true }), 'g')).toEqual({ pending: null });
        }
    });
    it('ignores every other key', () => {
        expect(actionFor(press('a'), null)).toEqual({ pending: null });
        expect(actionFor(press('Enter'), null)).toEqual({ pending: null });
    });
});

describe('typing targets', () => {
    const element = (tagName: string, extra: object = {}) => ({ tagName, getAttribute: () => null, ...extra }) as unknown as EventTarget;
    it('knows where letters are typed', () => {
        expect(isTypingTarget(element('INPUT', { type: 'search' }))).toBe(true);
        expect(isTypingTarget(element('INPUT', { type: 'text' }))).toBe(true);
        expect(isTypingTarget(element('TEXTAREA'))).toBe(true);
        expect(isTypingTarget(element('SELECT'))).toBe(true);
        expect(isTypingTarget(element('DIV', { isContentEditable: true }))).toBe(true);
    });
    it('does not count buttons, checkboxes or the page itself', () => {
        expect(isTypingTarget(element('BUTTON'))).toBe(false);
        expect(isTypingTarget(element('INPUT', { type: 'checkbox' }))).toBe(false);
        expect(isTypingTarget(element('BODY'))).toBe(false);
        expect(isTypingTarget(null)).toBe(false);
    });
});
