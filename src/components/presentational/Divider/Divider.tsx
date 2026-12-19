import React, { useContext } from "react";
import "./Divider.css"
import { ColorDefinition, resolveColor } from "../../../helpers/colors";
import { LayoutContext } from "../Layout";

export interface DividerProps {
    color?: ColorDefinition;
    className?: string;
    style?: React.CSSProperties;
}

export default function (props: DividerProps) {
    const layoutContext = useContext(LayoutContext);
    const color = resolveColor(layoutContext?.colorScheme, props.color);
    const className = ["mdhui-divider", props.className].filter(Boolean).join(" ");
    return <div className={className} style={{ ...props.style, ...(color && { borderBottomColor: color }) }} />
}
