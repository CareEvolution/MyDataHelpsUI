import { CSSProperties } from "react";
import "./background-image.css";

export interface OpacityGradientStop {
    position: number;
    opacity: number;
}

export interface OpacityGradient {
    type: "linear";
    angle: number;
    stops: OpacityGradientStop[];
}

export interface BackgroundImageDefinition {
    url: string;
    size?: CSSProperties["backgroundSize"];
    position?: CSSProperties["backgroundPosition"];
    opacity?: number;
    mask?: OpacityGradient;
}

export interface BackgroundImageProps {
    className?: string;
    style: CSSProperties;
}

export function getBackgroundImageProps(backgroundImage?: BackgroundImageDefinition): BackgroundImageProps {
    if (!backgroundImage?.url) {
        return { style: {} };
    }

    return {
        className: "mdhui-background-image",
        style: {
            "--mdhui-background-image": toCssUrl(backgroundImage.url),
            "--mdhui-background-image-size": backgroundImage.size || "cover",
            "--mdhui-background-image-position": backgroundImage.position || "center",
            "--mdhui-background-image-opacity": clamp(backgroundImage.opacity ?? 1, 0, 1),
            "--mdhui-background-image-mask": toCssMask(backgroundImage.mask),
        } as CSSProperties
    };
}

function toCssUrl(url: string): string {
    return `url("${url.replace(/["\\\r\n]/g, encodeURIComponent)}")`;
}

function toCssMask(mask?: OpacityGradient): string {
    const stops = mask?.stops?.filter(stop => Number.isFinite(stop.position) && Number.isFinite(stop.opacity)) ?? [];
    if (!mask || mask.type !== "linear" || !Number.isFinite(mask.angle) || stops.length < 2) {
        return "none";
    }

    const cssStops = stops.map(stop => `rgba(0, 0, 0, ${clamp(stop.opacity, 0, 1)}) ${stop.position}%`);
    return `linear-gradient(${mask.angle}deg, ${cssStops.join(", ")})`;
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}
