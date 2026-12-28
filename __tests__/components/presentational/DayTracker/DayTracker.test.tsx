/**
 * @jest-environment jsdom
 */
import React from 'react';
import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react';
import DayTracker from '../../../../src/components/presentational/DayTracker/DayTracker';

jest.mock('@careevolution/mydatahelps-js', () => ({
    __esModule: true,
    default: { getCurrentLanguage: jest.fn(() => 'en'), on: jest.fn(), off: jest.fn() }
}));

describe('DayTracker', () => {
    const days = [
        { date: '2026-03-01', state: 'complete' as const },
        { date: '2026-03-02', state: 'missed' as const },
        { date: '2026-03-03', state: 'future' as const, today: true, emphasized: true },
        { date: '2026-03-04', state: 'future' as const, emphasized: true }
    ];

    it('renders one bar per day with its state, emphasis and today classes', () => {
        const { container } = render(<DayTracker days={days} />);
        const bars = Array.from(container.querySelectorAll('.mdhui-day-tracker-day')).map(bar => bar.className);
        expect(bars).toEqual([
            'mdhui-day-tracker-day mdhui-day-tracker-complete',
            'mdhui-day-tracker-day mdhui-day-tracker-missed',
            'mdhui-day-tracker-day mdhui-day-tracker-future mdhui-day-tracker-emphasized mdhui-day-tracker-today',
            'mdhui-day-tracker-day mdhui-day-tracker-future mdhui-day-tracker-emphasized'
        ]);
    });

    it('summarizes progress for screen readers', () => {
        const { getByRole } = render(<DayTracker days={days} />);
        expect(getByRole('img').getAttribute('aria-label')).toBe('1 of 4 days completed');
    });

    it('passes colors through as variables', () => {
        const { getByRole } = render(<DayTracker days={days} completeColor="#112233" todayColor="#445566" />);
        const tracker = getByRole('img');
        expect(tracker.style.getPropertyValue('--mdhui-day-tracker-complete-color')).toBe('#112233');
        expect(tracker.style.getPropertyValue('--mdhui-day-tracker-today-color')).toBe('#445566');
        expect(tracker.style.getPropertyValue('--mdhui-day-tracker-missed-color')).toBe('');
    });

    it('renders nothing without days', () => {
        const { container } = render(<DayTracker days={[]} />);
        expect(container.firstChild).toBeNull();
    });
});
