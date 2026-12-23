import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { daysUntil, formatAirDate, formatCountdown, formatLongDate, formatRuntime } from './formatAirDate';

// "Today" is fixed to the middle of the day, 2026-12-15 (local time; the test run uses America/Los_Angeles).
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0)); });
afterEach(() => { vi.useRealTimers(); });

describe('formatAirDate', () => {
    it('shows the calendar date as written, not the previous day (west of UTC)', () => {
        expect(formatAirDate('2026-12-29')).toBe('Dec 29');
        expect(formatLongDate('2026-01-01')).toBe('Jan 1, 2026');
    });
    it('adds the year only when it is not the current one', () => {
        expect(formatAirDate('2026-03-02')).toBe('Mar 2');
        expect(formatAirDate('2025-03-02')).toBe('Mar 2, 2025');
    });
    it('is empty for a missing long date', () => {
        expect(formatLongDate()).toBe('');
        expect(formatLongDate('')).toBe('');
    });
});

describe('formatRuntime', () => {
    it.each([
        [95, '1h 35m'],
        [60, '1h'],
        [42, '42m'],
        [0, ''],
        [null, ''],
        [undefined, ''],
    ])('%s minutes -> %j', (minutes, expected) => {
        expect(formatRuntime(minutes)).toBe(expected);
    });
});

describe('daysUntil', () => {
    it('counts whole calendar days from today, whatever the time of day', () => {
        expect(daysUntil('2026-12-15')).toBe(0);
        expect(daysUntil('2026-12-16')).toBe(1);
        expect(daysUntil('2026-12-14')).toBe(-1);
        vi.setSystemTime(new Date(2026, 11, 15, 23, 59, 0));
        expect(daysUntil('2026-12-16')).toBe(1);
    });
    it('is correct across a daylight saving change', () => {
        vi.setSystemTime(new Date(2026, 2, 7, 12, 0, 0)); // US clocks go forward on 2026-03-08
        expect(daysUntil('2026-03-09')).toBe(2);
    });
    it('is null when there is no date', () => {
        expect(daysUntil()).toBeNull();
        expect(daysUntil(null)).toBeNull();
        expect(daysUntil('')).toBeNull();
    });
});

describe('formatCountdown', () => {
    it.each([
        ['2026-12-15', 'Today'],
        ['2026-12-16', 'Tomorrow'],
        ['2026-12-20', 'In 5 days'],
        ['2026-12-28', 'In 13 days'],
        ['2026-12-29', 'In 2 weeks'],
        ['2027-01-19', 'In 5 weeks'],
        ['2027-02-13', 'In 2 months'],
    ])('%s -> %j', (date, expected) => {
        expect(formatCountdown(date)).toBe(expected);
    });
    it('says nothing for past or missing dates, so stale data never claims something is coming', () => {
        expect(formatCountdown('2026-12-14')).toBe('');
        expect(formatCountdown('2020-01-01')).toBe('');
        expect(formatCountdown(null)).toBe('');
        expect(formatCountdown(undefined)).toBe('');
    });
});
