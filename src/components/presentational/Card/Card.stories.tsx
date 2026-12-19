import React from "react";
import Action from "../Action/Action";
import Layout from "../Layout"
import Card, { CardProps } from "./Card"
import "./Card.stories.css";
import { Goal } from '../../container';
import Section from "../Section";
import Divider from "../Divider";
import Title from "../Title";
import sampleLandscape from "../../../assets/sample-landscape.svg";
import { OpacityGradient } from "../../../helpers/background-image";

export default {
	title: "Presentational/Card",
	component: Card,
	parameters: {
		layout: 'fullscreen',
	}
};

let render = (args: CardProps) => <Layout><Card {...args} /></Layout>

export const CardAction = {
	args: {
		children: <Action onClick={() => {}} title="Baseline Survey" subtitle="Tap here to start your baseline survey" />
	},
	render: render
};

export const CardWithClass = {
	args: {
		className: "card-story-primary",
		children: <Action onClick={() => {}} title="Baseline Survey" subtitle="Tap here to start your baseline survey" />
	},
	render: render
};

export const SubtleVariant = {
	args: {
		variant: "subtle",
		children: <Action onClick={() => {}} title="Baseline Survey" subtitle="Tap here to start your baseline survey" />
	},
	render: render
};

export const HighlightVariant = {
	args: {
		variant: "highlight",
		children: <Action onClick={() => {}} title="Baseline Survey" subtitle="Tap here to start your baseline survey" />
	},
	render: render
};

export const NonClickableCard = {
	name: "Non-Clickable Card",
	args: {
		children: <>
			<Action title="Non-Clickable Card" subtitle="Observe that no console log appears when clicked." bottomBorder />
			<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
				<Goal variant="compact" label="Goal 1" targetValue={5} maxValue={10} valueProvider={{ type: 'static integer', getValue: async () => 7 }} />
				<Goal variant="compact" label="Goal 2" targetValue={5} maxValue={10} valueProvider={{ type: 'static integer', getValue: async () => 3 }} />
			</div>
		</>
	},
	render: render
};

export const ClickableCard = {
	name: "Clickable Card",
	args: {
		children: <>
			<Action title="Clickable Card" subtitle="Observe that a console log appears when clicked." bottomBorder />
			<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
				<Goal variant="compact" label="Goal 1" targetValue={5} maxValue={10} valueProvider={{ type: 'static integer', getValue: async () => 7 }} />
				<Goal variant="compact" label="Goal 2" targetValue={5} maxValue={10} valueProvider={{ type: 'static integer', getValue: async () => 3 }} />
			</div>
		</>,
		onClick: () => console.log("Card Clicked!")
	},
	render: render
};

const fadeFromLeft: OpacityGradient = {
	type: "linear",
	angle: 90,
	stops: [{ position: 25, opacity: 0 }, { position: 65, opacity: 1 }]
};

export const BackgroundImage = {
	args: {
		backgroundImage: { url: sampleLandscape },
		children: <Action onClick={() => {}} title="Baseline Survey" subtitle="Tap here to start your baseline survey" />
	},
	render: render
};

export const BackgroundImageWithFade = {
	args: {
		backgroundImage: { url: sampleLandscape, position: "right center", mask: fadeFromLeft },
		children: <div style={{ padding: 16 }}>
			<Title order={2}>2,000 points</Title>
			<div>Fades into the card color from the left</div>
		</div>
	},
	render: render
};

const renderSectionWithBackgroundImage = (colorScheme: "light" | "dark") => () => <Layout colorScheme={colorScheme}>
	<Card>
		<Section noTopMargin style={{ margin: 0, padding: 16, boxShadow: "none" }} backgroundImage={{ url: sampleLandscape, position: "right center", mask: fadeFromLeft }}>
			<Title order={2}>2,000 points</Title>
			<div>Section with a background image inside a card</div>
		</Section>
		<Divider />
		<Action onClick={() => {}} title="Next visit" subtitle="Monday, March 23" />
	</Card>
</Layout>;

export const SectionWithBackgroundImage = {
	render: renderSectionWithBackgroundImage("light")
};

export const SectionWithBackgroundImageDarkMode = {
	render: renderSectionWithBackgroundImage("dark")
};
