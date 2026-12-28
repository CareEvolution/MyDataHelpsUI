import React from "react";
import { Meta, StoryObj } from "@storybook/react";
import Layout from "../Layout";
import Card from "../Card";
import DayTracker, { DayTrackerDay, DayTrackerProps } from "./DayTracker";

const meta: Meta<typeof DayTracker> = {
    title: "Presentational/DayTracker",
    component: DayTracker,
    parameters: { layout: "fullscreen" }
};

export default meta;
type Story = StoryObj<typeof DayTracker>;

const pattern = "CCCMCCCCCCMCCCCCCCCMCTFFFF";

function createDays(todayComplete: boolean): DayTrackerDay[] {
    return pattern.split("").map((code, index) => ({
        date: `2026-03-${String(index + 1).padStart(2, "0")}`,
        state: code === "C" || (code === "T" && todayComplete) ? "complete" : code === "M" ? "missed" : "future",
        emphasized: index >= 12,
        today: code === "T"
    }));
}

const render = (colorScheme: "light" | "dark") => (args: DayTrackerProps) => <Layout colorScheme={colorScheme}>
    <Card style={{ padding: 16 }}>
        <DayTracker {...args} />
    </Card>
</Layout>;

export const Default: Story = {
    args: { days: createDays(false) },
    render: render("light")
};

export const TodayComplete: Story = {
    args: { days: createDays(true) },
    render: render("light")
};

export const DarkMode: Story = {
    args: { days: createDays(false) },
    render: render("dark")
};

export const CustomColors: Story = {
    args: {
        days: createDays(false),
        completeColor: "#2E5E8C",
        missedColor: "#C3C8CE",
        futureColor: "#FFFFFF",
        futureBorderColor: "#9CB8D3",
        todayColor: "#5C9AD6"
    },
    render: render("light")
};

export const NoEmphasis: Story = {
    args: { days: createDays(false).map(day => ({ ...day, emphasized: false })) },
    render: render("light")
};
