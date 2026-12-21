/**
 * @jest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react';
import MyDataHelps from '@careevolution/mydatahelps-js';
import { useInitializeView } from '../../src/helpers/Initialization';

const mockListeners: Record<string, Array<() => void>> = {};

jest.mock('@careevolution/mydatahelps-js', () => ({
    __esModule: true,
    default: {
        on: jest.fn((eventName: string, listener: () => void) => {
            (mockListeners[eventName] ??= []).push(listener);
        }),
        off: jest.fn((eventName: string, listener: () => void) => {
            mockListeners[eventName] = (mockListeners[eventName] ?? []).filter(existing => existing !== listener);
        })
    }
}));

async function advance(ms: number) {
    await act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
    });
}

function trigger(eventName: string) {
    act(() => mockListeners[eventName]?.forEach(listener => listener()));
}

describe("Initialization Tests", () => {
    describe('useInitializeView', () => {
        const initialize = jest.fn();

        beforeEach(() => {
            jest.useFakeTimers();
            jest.clearAllMocks();
            Object.keys(mockListeners).forEach(key => delete mockListeners[key]);
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        it('Should debounce its first initialization and subscribe to view events.', async () => {
            renderHook(() => useInitializeView(initialize, ['surveyDidFinish']));

            expect(MyDataHelps.on).toHaveBeenCalledTimes(2);
            expect(MyDataHelps.on).toHaveBeenCalledWith('applicationDidBecomeVisible', expect.any(Function));
            expect(MyDataHelps.on).toHaveBeenCalledWith('surveyDidFinish', expect.any(Function));

            await advance(499);
            expect(initialize).not.toHaveBeenCalled();
            await advance(1);
            expect(initialize).toHaveBeenCalledTimes(1);
            expect(initialize).toHaveBeenCalledWith([]);
        });

        it('Should debounce events and pass all distinct event names to initialization.', async () => {
            renderHook(() => useInitializeView(initialize, ['surveyDidFinish']));
            await advance(500);
            initialize.mockClear();

            trigger('applicationDidBecomeVisible');
            await advance(300);
            trigger('applicationDidBecomeVisible');
            await advance(300);
            trigger('surveyDidFinish');
            await advance(499);
            expect(initialize).not.toHaveBeenCalled();
            await advance(1);
            expect(initialize).toHaveBeenCalledTimes(1);
            expect(initialize).toHaveBeenCalledWith(['applicationDidBecomeVisible', 'surveyDidFinish']);
        });

        it('Should initialize immediately when dependencies change after the first initialization.', async () => {
            const { rerender } = renderHook(
                ({ value }) => useInitializeView(initialize, [], [value]),
                { initialProps: { value: 1 } }
            );
            await advance(500);
            initialize.mockClear();

            rerender({ value: 2 });

            expect(initialize).toHaveBeenCalledTimes(1);
            expect(initialize).toHaveBeenCalledWith([]);
        });

        it('Should not pass pending events when dependencies change.', async () => {
            const { rerender } = renderHook(
                ({ value }) => useInitializeView(initialize, ['surveyDidFinish'], [value]),
                { initialProps: { value: 1 } }
            );
            await advance(500);
            initialize.mockClear();

            trigger('surveyDidFinish');
            rerender({ value: 2 });
            await advance(500);

            expect(initialize).toHaveBeenCalledTimes(1);
            expect(initialize).toHaveBeenCalledWith([]);
        });

        it('Should cancel a pending initialization and remove event listeners on unmount.', async () => {
            const { unmount } = renderHook(() => useInitializeView(initialize, ['surveyDidFinish']));

            unmount();
            await advance(500);

            expect(initialize).not.toHaveBeenCalled();
            expect(MyDataHelps.off).toHaveBeenCalledTimes(2);
            expect(mockListeners['applicationDidBecomeVisible']).toHaveLength(0);
            expect(mockListeners['surveyDidFinish']).toHaveLength(0);
        });
    });
});