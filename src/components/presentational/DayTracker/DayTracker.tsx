import React, { CSSProperties, useContext } from "react";
import "./DayTracker.css";
import { ColorDefinition, resolveColor } from "../../../helpers/colors";
import { LayoutContext } from "../Layout";
import language from "../../../helpers/language";

export type DayTrackerDayState = "complete" | "missed" | "future";

export interface DayTrackerDay {
    date: string;
    state: DayTrackerDayState;
    emphasized?: boolean;
    today?: boolean;
}

export interface DayTrackerProps {
    days: DayTrackerDay[];
    completeColor?: ColorDefinition;
    missedColor?: ColorDefinition;
    futureColor?: ColorDefinition;
    futureBorderColor?: ColorDefinition;
    todayColor?: ColorDefinition;
    className?: string;
    style?: CSSProperties;
    innerRef?: React.Ref<HTMLDivElement>;
}

export default function DayTracker(props: DayTrackerProps) {
    const layoutContext = useContext(LayoutContext);
    if (!props.days.length) {
        return null;
    }

    const colorVariables = {
        "--mdhui-day-tracker-complete-color": resolveColor(layoutContext?.colorScheme, props.completeColor),
        "--mdhui-day-tracker-missed-color": resolveColor(layoutContext?.colorScheme, props.missedColor),
        "--mdhui-day-tracker-future-color": resolveColor(layoutContext?.colorScheme, props.futureColor),
        "--mdhui-day-tracker-future-border-color": resolveColor(layoutContext?.colorScheme, props.futureBorderColor),
        "--mdhui-day-tracker-today-color": resolveColor(layoutContext?.colorScheme, props.todayColor),
    } as CSSProperties;

    const completedCount = props.days.filter(day => day.state === "complete").length;
    const summary = language("day-tracker-summary", undefined, { completed: completedCount.toString(), total: props.days.length.toString() });

    return <div
        ref={props.innerRef}
        className={["mdhui-day-tracker", props.className].filter(Boolean).join(" ")}
        style={{ ...colorVariables, ...props.style }}
        role="img"
        aria-label={summary}>
        {props.days.map(day => <span key={day.date} className={getDayClassName(day)} />)}
    </div>;
}

function getDayClassName(day: DayTrackerDay): string {
    const classes = ["mdhui-day-tracker-day", `mdhui-day-tracker-${day.state}`];
    if (day.emphasized) {
        classes.push("mdhui-day-tracker-emphasized");
    }
    if (day.today) {
        classes.push("mdhui-day-tracker-today");
    }
    return classes.join(" ");
}
