/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, render } from '@testing-library/react';
import MyDataHelps from '@careevolution/mydatahelps-js';
import SurveyDayTracker from '../../../../src/components/container/SurveyDayTracker/SurveyDayTracker';

jest.mock('@careevolution/mydatahelps-js', () => ({
    __esModule: true,
    default: {
        getCurrentLanguage: jest.fn(() => 'en'),
        querySurveyResultsV2: jest.fn(),
        on: jest.fn(),
        off: jest.fn()
    }
}));

const querySurveyResultsV2Mock = MyDataHelps.querySurveyResultsV2 as jest.Mock;

async function renderTracker(element: React.ReactElement) {
    const result = render(element);
    await act(async () => {
        await jest.advanceTimersByTimeAsync(600);
    });
    return result;
}

function barStates(container: HTMLElement): string[] {
    return Array.from(container.querySelectorAll('.mdhui-day-tracker-day')).map(bar =>
        bar.className.split(' ').filter(c => c !== 'mdhui-day-tracker-day').map(c => c.replace('mdhui-day-tracker-', '')).join('+'));
}

describe('SurveyDayTracker', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date(2026, 2, 4, 12));
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('queries the elapsed days by event and marks the completed ones', async () => {
        querySurveyResultsV2Mock
            .mockResolvedValueOnce({ surveyResults: [{ event: '2026-03-01' }], nextPageID: 'page-2' })
            .mockResolvedValueOnce({ surveyResults: [{ event: '2026-03-03' }, { event: undefined }] });

        const { container } = await renderTracker(<SurveyDayTracker surveyName="Diary" startDate="2026-03-01" endDate="2026-03-06" emphasisStartDate="2026-03-05" />);

        expect(querySurveyResultsV2Mock).toHaveBeenNthCalledWith(1, { surveyName: 'Diary', event: ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04'] });
        expect(querySurveyResultsV2Mock).toHaveBeenNthCalledWith(2, { surveyName: 'Diary', event: ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04'], pageID: 'page-2' });
        expect(barStates(container)).toEqual(['complete', 'missed', 'complete', 'future+today', 'future+emphasized', 'future+emphasized']);
    });

    it('queries the elapsed days by inserted date and marks the local day each result was submitted', async () => {
        querySurveyResultsV2Mock.mockResolvedValueOnce({
            surveyResults: [
                { event: '2026-02-01', insertedDate: new Date(2026, 2, 2, 23, 30).toISOString() },
                { insertedDate: new Date(2026, 2, 4, 8).toISOString() }
            ]
        });

        const { container } = await renderTracker(<SurveyDayTracker surveyName="Diary" startDate="2026-03-01" endDate="2026-03-06" dateSource="insertedDate" />);

        expect(querySurveyResultsV2Mock).toHaveBeenCalledWith({
            surveyName: 'Diary',
            insertedAfter: new Date(2026, 2, 1).toISOString(),
            insertedBefore: new Date(2026, 2, 4, 23, 59, 59, 999).toISOString()
        });
        expect(barStates(container)).toEqual(['missed', 'complete', 'missed', 'complete+today', 'future', 'future']);
    });

    it('skips the query before the window starts', async () => {
        const { container } = await renderTracker(<SurveyDayTracker surveyName="Diary" startDate="2026-03-10" endDate="2026-03-12" />);
        expect(querySurveyResultsV2Mock).not.toHaveBeenCalled();
        expect(barStates(container)).toEqual(['future', 'future', 'future']);
    });

    it.each([
        ['a missing start date', undefined, '2026-03-06'],
        ['an end before the start', '2026-03-06', '2026-03-01'],
        ['an end date that has passed', '2026-02-20', '2026-03-03'],
        ['a window over 60 days', '2026-02-01', '2026-04-05']
    ])('renders nothing for %s', async (_, startDate, endDate) => {
        querySurveyResultsV2Mock.mockResolvedValue({ surveyResults: [] });
        const { container } = await renderTracker(<SurveyDayTracker surveyName="Diary" startDate={startDate} endDate={endDate} />);
        expect(container.firstChild).toBeNull();
    });

    it('uses preview data without querying', async () => {
        const { container } = await renderTracker(<SurveyDayTracker surveyName="Diary" startDate="2026-03-01" endDate="2026-03-06" previewState="TodayComplete" />);
        expect(querySurveyResultsV2Mock).not.toHaveBeenCalled();
        expect(barStates(container)[3]).toBe('complete+today');
    });
});
