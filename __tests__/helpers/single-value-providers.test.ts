import { beforeEach, describe, expect, it } from '@jest/globals';
import MyDataHelps from '@careevolution/mydatahelps-js';
import { queryDailyData } from '../../src/helpers/query-daily-data';
import { createCustomFieldIntegerValueProvider, createDaysWithDataValueProvider, createRandomIntegerValueProvider, createStaticIntegerValueProvider, CustomFieldIntegerValueProvider, DaysWithDataValueProvider, RandomIntegerValueProvider, StaticIntegerValueProvider } from '../../src/helpers/single-value-providers';
import { startOfToday, subDays } from 'date-fns';

jest.mock('@careevolution/mydatahelps-js', () => ({
    __esModule: true,
    default: { getParticipantInfo: jest.fn() }
}));

jest.mock('../../src/helpers/query-daily-data', () => ({
    queryDailyData: jest.fn()
}));

const getParticipantInfoMock = MyDataHelps.getParticipantInfo as jest.Mock;
const queryDailyDataMock = queryDailyData as jest.Mock;

describe('Single Value Provider Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Static Integer Provider', () => {
        it('Should return its configured value and include it in its key.', async () => {
            const provider = createStaticIntegerValueProvider(12);

            expect(provider).toBeInstanceOf(StaticIntegerValueProvider);
            expect(provider.getKey()).toBe(JSON.stringify(['static integer', 12]));
            await expect(provider.getValue()).resolves.toBe(12);
        });
    });

    describe('Random Integer Provider', () => {
        it('Should return a new random integer on each call and include the maximum in its key.', async () => {
            const random = jest.spyOn(Math, 'random')
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.999);

            const provider = createRandomIntegerValueProvider(5);

            expect(provider).toBeInstanceOf(RandomIntegerValueProvider);
            expect(provider.getKey()).toBe(JSON.stringify(['random integer', 5]));
            await expect(provider.getValue()).resolves.toBe(3);
            await expect(provider.getValue()).resolves.toBe(5);
        });
    });

    describe('Custom Field Integer Provider', () => {
        it('Should read and parse the configured participant custom field.', async () => {
            getParticipantInfoMock.mockResolvedValue({ customFields: { steps: '123abc' } });
            const provider = createCustomFieldIntegerValueProvider('steps');

            expect(provider).toBeInstanceOf(CustomFieldIntegerValueProvider);
            expect(provider.getKey()).toBe(JSON.stringify(['custom field integer', 'steps']));
            await expect(provider.getValue()).resolves.toBe(123);
            expect(getParticipantInfoMock).toHaveBeenCalledTimes(1);
        });

        it('Should return undefined for a missing or non-numeric field.', async () => {
            getParticipantInfoMock.mockResolvedValue({ customFields: { other: '42', steps: 'not a number' } });
            await expect(createCustomFieldIntegerValueProvider('steps').getValue()).resolves.toBeUndefined();
            await expect(createCustomFieldIntegerValueProvider('missing').getValue()).resolves.toBeUndefined();
        });

        it('Should not request participant info for an empty field name.', async () => {
            await expect(createCustomFieldIntegerValueProvider('').getValue()).resolves.toBeUndefined();
            expect(getParticipantInfoMock).not.toHaveBeenCalled();
        });
    });

    describe('Days With Data Provider', () => {
        it('Should count days with positive data in its configured range and include the range in its key.', async () => {
            queryDailyDataMock.mockResolvedValue({ day1: 0, day2: 2, day3: 1, day4: -1 });
            const provider = createDaysWithDataValueProvider('steps', 5);
            const today = startOfToday();

            expect(provider).toBeInstanceOf(DaysWithDataValueProvider);
            expect(provider.getKey()).toBe(JSON.stringify(['days with data', 'steps', 5]));
            await expect(provider.getValue()).resolves.toBe(2);
            expect(queryDailyDataMock).toHaveBeenCalledWith('steps', subDays(today, 5), today);
        });

        it('Should return zero when no daily data is available.', async () => {
            queryDailyDataMock.mockResolvedValue({});
            await expect(createDaysWithDataValueProvider('steps', 5).getValue()).resolves.toBe(0);
        });

        it('Should reject a negative days-in-past value.', () => {
            expect(() => createDaysWithDataValueProvider('steps', -1)).toThrow('daysInPast must be a non-negative number');
        });
    });
});
