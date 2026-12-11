import { addDays, differenceInCalendarDays, formatISO, isValid, parseISO } from "date-fns";
import { DayTrackerDay } from "../../presentational/DayTracker";

export const maxTrackerDays = 60;

export interface TrackerDayOptions {
    startDate?: string;
    endDate?: string;
    emphasisStartDate?: string;
    today: string;
    completedDays: Set<string>;
}

export function toDayKey(value?: string): string | undefined {
    if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value)) {
        return undefined;
    }
    const dayKey = value.substring(0, 10);
    const date = parseISO(dayKey);
    return isValid(date) && formatDayKey(date) === dayKey ? dayKey : undefined;
}

export function getTrackerDayKeys(startDate?: string, endDate?: string): string[] | undefined {
    const startKey = toDayKey(startDate);
    const endKey = toDayKey(endDate);
    if (!startKey || !endKey) {
        return undefined;
    }

    const start = parseISO(startKey);
    const dayCount = differenceInCalendarDays(parseISO(endKey), start) + 1;
    if (dayCount < 1 || dayCount > maxTrackerDays) {
        return undefined;
    }

    return Array.from({ length: dayCount }, (_, index) => formatDayKey(addDays(start, index)));
}

export function getTrackerDays(options: TrackerDayOptions): DayTrackerDay[] | undefined {
    const dayKeys = getTrackerDayKeys(options.startDate, options.endDate);
    if (!dayKeys || options.today > dayKeys[dayKeys.length - 1]) {
        return undefined;
    }

    const emphasisStart = toDayKey(options.emphasisStartDate);
    return dayKeys.map(date => ({
        date,
        state: options.completedDays.has(date) ? "complete" : date < options.today ? "missed" : "future",
        emphasized: !!emphasisStart && date >= emphasisStart,
        today: date === options.today
    }));
}

function formatDayKey(date: Date): string {
    return formatISO(date, { representation: "date" });
}
