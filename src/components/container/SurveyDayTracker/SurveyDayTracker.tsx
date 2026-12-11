import React, { useState } from "react";
import DayTracker, { DayTrackerProps } from "../../presentational/DayTracker";
import { useInitializeView } from "../../../helpers/Initialization";
import { queryAllSurveyResultsV2 } from "../../../helpers/query-all-survey-results-v2";
import getDayKey from "../../../helpers/get-day-key";
import { getTrackerDayKeys, getTrackerDays } from "./tracker-days";

export type SurveyDayTrackerPreviewState = "Default" | "TodayComplete";

export interface SurveyDayTrackerProps extends Omit<DayTrackerProps, "days"> {
    surveyName: string;
    startDate?: string;
    endDate?: string;
    emphasisStartDate?: string;
    previewState?: SurveyDayTrackerPreviewState;
}

export default function SurveyDayTracker(props: SurveyDayTrackerProps) {
    const { surveyName, startDate, endDate, emphasisStartDate, previewState, ...dayTrackerProps } = props;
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
        const results = await queryAllSurveyResultsV2({ surveyName, event: elapsedDays });
        setCompletedDays(new Set(results.filter(result => result.event).map(result => getDayKey(result.event!))));
    }

    useInitializeView(initialize, ["surveyDidFinish"], [previewState, surveyName, startDate, endDate]);

    if (!completedDays) {
        return null;
    }

    const days = getTrackerDays({ startDate, endDate, emphasisStartDate, today, completedDays });
    if (!days) {
        return null;
    }

    return <DayTracker {...dayTrackerProps} days={days} />;
}

function getPreviewCompletedDays(elapsedDays: string[], today: string, previewState: SurveyDayTrackerPreviewState): Set<string> {
    return new Set(elapsedDays.filter((day, index) => {
        if (day === today) {
            return previewState === "TodayComplete";
        }
        return index % 6 !== 3;
    }));
}
