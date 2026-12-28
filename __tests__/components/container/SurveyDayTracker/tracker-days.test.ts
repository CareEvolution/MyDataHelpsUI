import { describe, expect, it } from '@jest/globals';
import { getTrackerDayKeys, getTrackerDays, toDayKey } from '../../../../src/components/container/SurveyDayTracker/tracker-days';

describe('toDayKey', () => {
    it('keeps the wall-clock date of an ISO string', () => {
        expect(toDayKey('2026-03-23')).toBe('2026-03-23');
        expect(toDayKey('2026-03-23T23:30:00-08:00')).toBe('2026-03-23');
    });

    it('rejects missing and impossible dates', () => {
        expect(toDayKey(undefined)).toBeUndefined();
        expect(toDayKey('')).toBeUndefined();
        expect(toDayKey('March 23')).toBeUndefined();
        expect(toDayKey('2026-02-31')).toBeUndefined();
    });
});

describe('getTrackerDayKeys', () => {
    it('lists every day from start to end inclusive', () => {
        expect(getTrackerDayKeys('2026-02-27', '2026-03-02')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02']);
    });

    it('steps over a daylight saving change one calendar day at a time', () => {
        expect(getTrackerDayKeys('2026-03-07', '2026-03-09')).toEqual(['2026-03-07', '2026-03-08', '2026-03-09']);
    });

    it('allows a single day and up to 60 days', () => {
        expect(getTrackerDayKeys('2026-03-01', '2026-03-01')).toHaveLength(1);
        expect(getTrackerDayKeys('2026-03-01', '2026-04-29')).toHaveLength(60);
    });

    it('returns nothing for an end before the start, over 60 days, or a bad date', () => {
        expect(getTrackerDayKeys('2026-03-02', '2026-03-01')).toBeUndefined();
        expect(getTrackerDayKeys('2026-03-01', '2026-04-30')).toBeUndefined();
        expect(getTrackerDayKeys(undefined, '2026-03-01')).toBeUndefined();
        expect(getTrackerDayKeys('2026-03-01', 'soon')).toBeUndefined();
    });
});

describe('getTrackerDays', () => {
    const base = { startDate: '2026-03-01', endDate: '2026-03-06', today: '2026-03-04', completedDays: new Set(['2026-03-01', '2026-03-03']) };

    it('marks complete, missed, today and future days', () => {
        const days = getTrackerDays(base)!;
        expect(days.map(day => day.state)).toEqual(['complete', 'missed', 'complete', 'future', 'future', 'future']);
        expect(days.map(day => !!day.today)).toEqual([false, false, false, true, false, false]);
    });

    it('marks today complete once its survey is done', () => {
        const days = getTrackerDays({ ...base, completedDays: new Set(['2026-03-04']) })!;
        expect(days[3]).toEqual({ date: '2026-03-04', state: 'complete', emphasized: false, today: true });
    });

    it('emphasizes days on or after the emphasis start', () => {
        const days = getTrackerDays({ ...base, emphasisStartDate: '2026-03-05' })!;
        expect(days.map(day => day.emphasized)).toEqual([false, false, false, false, true, true]);
    });

    it('shows every day as future before the window starts', () => {
        const days = getTrackerDays({ ...base, today: '2026-02-20', completedDays: new Set() })!;
        expect(days.every(day => day.state === 'future' && !day.today)).toBe(true);
    });

    it('hides once today is past the end date', () => {
        expect(getTrackerDays({ ...base, today: '2026-03-06' })).toBeDefined();
        expect(getTrackerDays({ ...base, today: '2026-03-07' })).toBeUndefined();
    });
});
