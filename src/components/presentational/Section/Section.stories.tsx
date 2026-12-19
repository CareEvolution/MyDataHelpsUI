﻿import React from "react";
import Layout from "../Layout";
import Section, { SectionProps } from "./Section";
import { Meta, StoryObj } from "@storybook/react";
import sampleLandscape from "../../../assets/sample-landscape.svg";

const meta: Meta<typeof Section> = {
	title: "Presentational/Section",
	component: Section,
	parameters: {
		layout: 'fullscreen'
	}
};

export default meta;
type Story = StoryObj<typeof Section>;

const render = (args: SectionProps) => <Layout colorScheme="auto">
	<div>Content above section</div>
	<Section {...args}>
		<div>Section </div>
	</Section>
	<div>Content below section</div>
</Layout>;

export const Default: Story = {
	render: render
};

export const NoTopMargin: Story = {
	args: { noTopMargin: true },
	render: render
};

export const BackgroundColor: Story = {
	args: { backgroundColor: "var(--mdhui-color-primary)" },
	render: render
};

export const BackgroundImage: Story = {
	args: { backgroundImage: { url: sampleLandscape } },
	render: render
};

export const BackgroundImageWithFade: Story = {
	args: {
		backgroundImage: {
			url: sampleLandscape,
			position: "right center",
			mask: { type: "linear", angle: 90, stops: [{ position: 20, opacity: 0 }, { position: 70, opacity: 1 }] }
		}
	},
	render: render
};
