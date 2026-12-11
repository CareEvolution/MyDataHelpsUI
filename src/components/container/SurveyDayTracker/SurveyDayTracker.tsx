import React, { useState } from "react";
import { endOfDay, parseISO, startOfDay } from "date-fns";
import DayTracker, { DayTrackerProps } from "../../presentational/DayTracker";
import { useInitializeView } from "../../../helpers/Initialization";
import { queryAllSurveyResultsV2 } from "../../../helpers/query-all-survey-results-v2";
import getDayKey from "../../../helpers/get-day-key";
import { getTrackerDayKeys, getTrackerDays } from "./tracker-days";

export type SurveyDayTrackerPreviewState = "Default" | "TodayComplete";
export type SurveyDayTrackerDateSource = "event" | "insertedDate";

export interface SurveyDayTrackerProps extends Omit<DayTrackerProps, "days"> {
    surveyName: string;
    startDate?: string;
    endDate?: string;
    emphasisStartDate?: string;
    dateSource?: SurveyDayTrackerDateSource;
    previewState?: SurveyDayTrackerPreviewState;
}

export default function SurveyDayTracker(props: SurveyDayTrackerProps) {
    const { surveyName, startDate, endDate, emphasisStartDate, dateSource = "event", previewState, ...dayTrackerProps } = props;
    const [completedDays, setCompletedDays] = useState<Set<string>>();
    const today = getDayKey(new Date());

    async function initialize() {
        const elapsedDays = getTrackerDayKeys(startDate, endDate)?.filter(day => day <= today) ?? [];
        if (previewState) {
            setCompletedDays(getPreviewCompletedDays(elapsedDays, today, previewState));
            return;
        }
        if (!elapsedDays.length) {
            setCompletedDays(new Set());
            return;
        }
        setCompletedDays(dateSource === "insertedDate"
            ? await getDaysByInsertedDate(surveyName, elapsedDays)
            : await getDaysByEvent(surveyName, elapsedDays));
    }

    useInitializeView(initialize, ["surveyDidFinish"], [previewState, surveyName, startDate, endDate, dateSource]);

    if (!completedDays) {
        return null;
    }

    const days = getTrackerDays({ startDate, endDate, emphasisStartDate, today, completedDays });
    if (!days) {
        return null;
    }

    return <DayTracker {...dayTrackerProps} days={days} />;
}

async function getDaysByEvent(surveyName: string, days: string[]): Promise<Set<string>> {
    const results = await queryAllSurveyResultsV2({ surveyName, event: days });
    return toDayKeys(results.map(result => result.event));
}

async function getDaysByInsertedDate(surveyName: string, days: string[]): Promise<Set<string>> {
    const results = await queryAllSurveyResultsV2({
        surveyName,
        insertedAfter: startOfDay(parseISO(days[0])).toISOString(),
        insertedBefore: endOfDay(parseISO(days[days.length - 1])).toISOString()
    });
    return toDayKeys(results.map(result => result.insertedDate && parseISO(result.insertedDate)));
}

function toDayKeys(dates: (string | Date | undefined)[]): Set<string> {
    return new Set(dates.filter((date): date is string | Date => !!date).map(date => getDayKey(date)));
}

function getPreviewCompletedDays(elapsedDays: string[], today: string, previewState: SurveyDayTrackerPreviewState): Set<string> {
    return new Set(elapsedDays.filter((day, index) => {
        if (day === today) {
            return previewState === "TodayComplete";
        }
        return index % 6 !== 3;
    }));
}
