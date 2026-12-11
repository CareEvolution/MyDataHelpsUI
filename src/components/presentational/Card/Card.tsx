import React, { useContext } from 'react';
import "./Card.css"
import ShinyOverlay from '../ShinyOverlay/ShinyOverlay';
import { ColorDefinition, resolveColor } from '../../../helpers/colors';
import { LayoutContext } from '../Layout';
import { BackgroundImageDefinition, getBackgroundImageProps } from '../../../helpers/background-image';

export interface CardProps {
	className?: string;
	children?: React.ReactNode;
	allowOverflow?: boolean;
	innerRef?: React.Ref<HTMLDivElement>;
	variant?: "default" | "subtle" | "highlight";
	backgroundColor?: ColorDefinition;
	backgroundImage?: BackgroundImageDefinition;
	onClick?: () => void;
	style?: React.CSSProperties;
}

export default function (props: CardProps) {
	if (!props.children) {
		return null;
	}

	let classes = ["mdhui-card"];
	if (props.allowOverflow) {
		classes.push("allow-overflow");
	}
	if (props.className) {
		classes.push(props.className);
	}
	let backgroundImage = getBackgroundImageProps(props.backgroundImage);
	if (backgroundImage.className) {
		classes.push(backgroundImage.className);
	}
	let variant = props.variant || "default";
	classes.push(`mdhui-card-${variant}`);
	if (variant == "highlight") {
		classes.push("mdhui-color-scheme-dark");
	}

	let layoutContext = useContext(LayoutContext);
	let backgroundColor = resolveColor(layoutContext?.colorScheme, props.backgroundColor);

	return (
		<div style={{ ...props.style, ...backgroundImage.style, backgroundColor: backgroundColor, ...(props.onClick && { cursor: "pointer" }) }} ref={props.innerRef} className={classes.join(" ")} onClick={props.onClick}>
			{props.children}
			{props.children && variant === "highlight" && <ShinyOverlay />}
		</div>
	);
}