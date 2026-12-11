import React, { useContext } from 'react';
import "./Section.css"
import { ColorDefinition, resolveColor } from '../../../helpers/colors';
import { LayoutContext } from '../Layout';
import { BackgroundImageDefinition, getBackgroundImageProps } from '../../../helpers/background-image';

export interface SectionProps {
	children?: React.ReactNode;
	className?: string;
	noTopMargin?: boolean;
	innerRef?: React.Ref<HTMLDivElement>;
	backgroundColor?: ColorDefinition;
	backgroundImage?: BackgroundImageDefinition;
	style?: React.CSSProperties;
}

export default function Section(props: SectionProps) {
	if (!props.children) {
		return null;
	}

	let layoutContext = useContext(LayoutContext);
	let backgroundColor = resolveColor(layoutContext?.colorScheme, props.backgroundColor);
	let backgroundImage = getBackgroundImageProps(props.backgroundImage);
	let classes = ["mdhui-section"];
	if (props.className) {
		classes.push(props.className);
	}
	if (props.noTopMargin) {
		classes.push("mdhui-section-no-top-margin");
	}
	if (backgroundImage.className) {
		classes.push(backgroundImage.className);
	}
	return (
		<div ref={props.innerRef}
			style={{ ...props.style, ...backgroundImage.style, backgroundColor: backgroundColor }}
			className={classes.join(" ")}>
			{props.children}
		</div>
	);
}