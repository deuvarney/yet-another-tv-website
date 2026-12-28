import { describe, expect, it } from 'vitest';
import { calendarWeeks, fromIsoDate, toIsoDate, weekStartsOn } from './calendar';

describe('calendarWeeks', () => {
    it('covers the weeks from today to the last day of the window (Monday first)', () => {
        // Tue 2026-12-15 + 14 days: the last day is Mon 2026-12-28. Monday-first weeks: 14-20, 21-27, 28-3
        const weeks = calendarWeeks('2026-12-15', 1);
        expect(weeks).toHaveLength(3);
        expect(weeks.every((week) => week.length === 7)).toBe(true);
        expect(weeks[0][0].date).toBe('2026-12-14');
        expect(weeks[2][6].date).toBe('2027-01-03');
    });

    it('starts the week on the language\'s first day', () => {
        // Sunday first: 13-19, 20-26, 27-2
        const weeks = calendarWeeks('2026-12-15', 0);
        expect(weeks[0][0].date).toBe('2026-12-13');
        expect(weeks[0][0].isOutside).toBe(true);
    });

    it('marks today, the days outside the window and the first of a month', () => {
        const cells = calendarWeeks('2026-12-15', 1).flat();
        expect(cells.filter((cell) => cell.isToday).map((cell) => cell.date)).toEqual(['2026-12-15']);
        expect(cells.find((cell) => cell.date === '2026-12-14')!.isOutside).toBe(true);
        expect(cells.find((cell) => cell.date === '2026-12-15')!.isOutside).toBe(false);
        expect(cells.find((cell) => cell.date === '2026-12-28')!.isOutside).toBe(false);
        expect(cells.find((cell) => cell.date === '2026-12-29')!.isOutside).toBe(true);
        expect(cells.filter((cell) => cell.startsMonth).map((cell) => cell.date)).toEqual(['2026-12-14', '2027-01-01']);
    });

    it('is one week when the window fits in it, and crosses a year end', () => {
        expect(calendarWeeks('2026-12-14', 1, 7)).toHaveLength(1);
        expect(calendarWeeks('2026-12-30', 1).flat().some((cell) => cell.date === '2027-01-01')).toBe(true);
    });
});

describe('dates and week data', () => {
    it('round-trips local dates', () => {
        expect(toIsoDate(fromIsoDate('2026-02-09'))).toBe('2026-02-09');
        expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    });
    it('knows which day the week starts on', () => {
        expect(weekStartsOn('en-US')).toBe(0);
        expect(weekStartsOn('de')).toBe(1);
        expect(weekStartsOn('fr')).toBe(1);
    });
    it('falls back to Monday for text that is not a language', () => {
        expect(weekStartsOn('not a locale!!')).toBe(1);
    });
});
