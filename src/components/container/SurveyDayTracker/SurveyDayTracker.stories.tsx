import React from "react";
import { Meta, StoryObj } from "@storybook/react";
import { addDays, formatISO } from "date-fns";
import Layout from "../../presentational/Layout";
import Card from "../../presentational/Card";
import Section from "../../presentational/Section";
import Divider from "../../presentational/Divider";
import Title from "../../presentational/Title";
import Action from "../../presentational/Action";
import sampleLandscape from "../../../assets/sample-landscape.svg";
import SurveyDayTracker, { SurveyDayTrackerProps } from "./SurveyDayTracker";

const meta: Meta<typeof SurveyDayTracker> = {
    title: "Container/SurveyDayTracker",
    component: SurveyDayTracker,
    parameters: { layout: "fullscreen" },
    argTypes: {
        dateSource: { control: "radio", options: ["event", "insertedDate"] }
    }
};

export default meta;
type Story = StoryObj<typeof SurveyDayTracker>;

const dayFromToday = (offset: number) => formatISO(addDays(new Date(), offset), { representation: "date" });

const visitWindow: SurveyDayTrackerProps = {
    surveyName: "Daily Diary",
    startDate: dayFromToday(-20),
    endDate: dayFromToday(7),
    emphasisStartDate: dayFromToday(-6),
    previewState: "Default"
};

const render = (args: SurveyDayTrackerProps) => <Layout colorScheme="auto">
    <Card style={{ padding: 16 }}>
        <SurveyDayTracker {...args} />
    </Card>
</Layout>;

export const Default: Story = {
    args: visitWindow,
    render: render
};

export const TodayComplete: Story = {
    args: { ...visitWindow, previewState: "TodayComplete" },
    render: render
};

export const BeforeWindowStarts: Story = {
    args: { ...visitWindow, startDate: dayFromToday(3), endDate: dayFromToday(30), emphasisStartDate: dayFromToday(17) },
    render: render
};

export const HiddenOverSixtyDays: Story = {
    name: "Hidden: window over 60 days",
    args: { ...visitWindow, startDate: dayFromToday(-70) },
    render: render
};

export const HiddenAfterEndDate: Story = {
    name: "Hidden: end date passed",
    args: { ...visitWindow, startDate: dayFromToday(-30), endDate: dayFromToday(-1) },
    render: render
};

export const InCardWithBackgroundImage: Story = {
    render: () => <Layout colorScheme="auto">
        <Card>
            <Section noTopMargin style={{ margin: 0, padding: 16, boxShadow: "none" }} backgroundImage={{
                url: sampleLandscape,
                position: "right center",
                mask: { type: "linear", angle: 90, stops: [{ position: 25, opacity: 0 }, { position: 65, opacity: 1 }] }
            }}>
                <Title order={2}>2,000 points</Title>
                <SurveyDayTracker {...visitWindow} style={{ marginTop: 12 }} />
            </Section>
            <Divider />
            <Action onClick={() => {}} title="Next visit" subtitle="In 7 days" />
        </Card>
    </Layout>
};
