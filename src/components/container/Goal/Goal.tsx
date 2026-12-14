import React, { CSSProperties, useContext, useEffect, useId, useState } from 'react';
import './Goal.css';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowsRotate, faStar } from '@fortawesome/free-solid-svg-icons';
import { ColorDefinition, resolveColor, SingleValueProvider, useInitializeView } from '../../../helpers';
import { LayoutContext } from '../../presentational';
import { IconDefinition } from '@fortawesome/fontawesome-common-types';
import { createPreviewValueProvider, GoalPreviewState } from './Goal.previewData';
import { FontAwesomeSvgIcon } from 'react-fontawesome-svg-icon';
import { findLast } from 'lodash';

export interface GoalProgressImage {
    src: string;
    alt?: string;
    /** Crop offset from 0 (top or left) to 100 (bottom or right); defaults to 50 (center). */
    position?: number;
    /** Optional text shown on the ribbon when every progress slice is earned. */
    completeText?: string;
}

export interface GoalColorConfiguration {
    statusColor?: ColorDefinition;
    onSegmentColor?: ColorDefinition;
    offSegmentColor?: ColorDefinition;
    iconColor?: ColorDefinition;
    iconBackgroundColor?: ColorDefinition;
}

/**
 * This function lets us distinguish between ColorDefinition values and newer GoalColorConfiguration values, since some properties can be set to either.
 *
 * A key differentiator is whether the lightMode or darkMode properties are present. An empty object ({}) could technically be either one, but we assume
 * it is a GoalColorConfiguration and return true since it functions just fine as a GoalColorConfiguration.
 */
export function isGoalColorConfiguration(obj: ColorDefinition | GoalColorConfiguration | undefined): obj is GoalColorConfiguration {
    return obj !== undefined && typeof obj === 'object' && !('lightMode' in obj || 'darkMode' in obj);
}

export interface GoalTarget {
    targetValue: number;
    color?: ColorDefinition;
    inProgressColors?: GoalColorConfiguration;
}

export interface GoalProps {
    previewState?: 'loading' | GoalPreviewState;
    variant?: 'verbose' | 'compact' | 'chart-only';
    /** Renders image-based pie progress instead of the ring-and-icon display. */
    progressImage?: GoalProgressImage;
    label: string;
    description?: string;
    targetValue: number | GoalTarget[];
    maxValue: number;
    valueProvider: SingleValueProvider<number>;
    maxSegments?: number;
    icon?: IconDefinition;
    notStartedColor?: ColorDefinition | GoalColorConfiguration;
    inProgressColor?: ColorDefinition | GoalColorConfiguration;
    completedColor?: ColorDefinition | GoalColorConfiguration;
    loadingIndicatorColor?: ColorDefinition;
    progressBarColor?: ColorDefinition;
    progressBarBackgroundColor?: ColorDefinition;
    style?: CSSProperties;
    innerRef?: React.Ref<HTMLDivElement>;
}

export default function Goal(props: GoalProps) {
    const layoutContext = useContext(LayoutContext);

    const [loading, setLoading] = useState<boolean>(true);
    const [value, setValue] = useState<number>(0);

    useInitializeView(() => {
        setLoading(true);
        setValue(0);

        if (props.previewState === 'loading') {
            return;
        }

        const valueProvider = props.previewState
            ? createPreviewValueProvider(props.previewState, props.targetValue, props.maxValue)
            : props.valueProvider;

        valueProvider.getValue().then(value => {
            setValue(Math.max(0, Math.min(value ?? 0, props.maxValue)));
            setLoading(false);
        });
    }, [], [props.previewState, props.targetValue, props.maxValue, props.valueProvider]);

    const defaultColor = 'var(--mdhui-text-color-3)';
    const defaultInProgressColor = 'var(--mdhui-color-primary-text)';
    const defaultCompletedColor = 'var(--mdhui-color-success-text)';
    // The ring segments are data ink; the status text and icon beside them are foreground.
    const defaultInProgressSegmentColor = 'var(--mdhui-color-primary-mark)';
    const defaultCompletedSegmentColor = 'var(--mdhui-color-success-mark)';

    // These next few blocks of code are for backward compatibility.  When necessary, they map individual ColorDefinitions onto
    // the new GoalColorConfiguration model in a way that retains backward compatible coloring behavior.
    const notStartedColors: GoalColorConfiguration = isGoalColorConfiguration(props.notStartedColor) ? props.notStartedColor : {
        statusColor: props.notStartedColor,
        onSegmentColor: props.notStartedColor,
        offSegmentColor: props.notStartedColor,
        iconColor: props.notStartedColor
    };

    const inProgressColors: GoalColorConfiguration = isGoalColorConfiguration(props.inProgressColor) ? props.inProgressColor : {
        statusColor: props.inProgressColor,
        onSegmentColor: props.inProgressColor,
        iconColor: props.inProgressColor
    };

    const completedColors: GoalColorConfiguration = isGoalColorConfiguration(props.completedColor) ? props.completedColor : {
        statusColor: props.completedColor,
        onSegmentColor: props.completedColor,
        iconColor: props.completedColor
    };

    const targetsMinToMax: GoalTarget[] = typeof props.targetValue === 'number'
        ? [{ targetValue: props.targetValue, color: completedColors.statusColor }]
        : [...props.targetValue].sort((a, b) => a.targetValue - b.targetValue);

    const maxTargetMet = findLast(targetsMinToMax, target => target.targetValue <= value);
    const nextTarget = targetsMinToMax.find(target => target.targetValue > value);

    const denominator = targetsMinToMax.length <= 1 ? props.maxValue : nextTarget?.targetValue ?? props.maxValue;

    let scaledNumerator = value;
    let scaledDenominator = denominator;
    if (props.maxSegments && scaledDenominator > props.maxSegments) {
        let scale = scaledDenominator / props.maxSegments;
        scaledDenominator /= scale;
        scaledNumerator = scaledNumerator === 0 ? 0 : Math.max(Math.floor(scaledNumerator / scale), 1);
    }

    const loadingIndicatorColor = resolveColor(layoutContext.colorScheme, props.loadingIndicatorColor) ?? defaultColor;

    // GoalColorConfiguration objects consist of zero or more potentially unresolved ColorDefinition properties. In order
    // to use those colors, they each need to be resolved using the current color scheme.  This helper function takes a
    // GoalColorConfiguration object, loops through all of its properties, resolves each color, and creates a return object
    // that has the same keys as the input, but with the respective resolved colors set for each.
    const resolveGoalColors = (colors: GoalColorConfiguration | undefined): { [key in keyof GoalColorConfiguration]: string | undefined } => {
        if (colors === undefined) return {};
        return Object.fromEntries(Object.entries(colors).map(([key, value]) => {
            return [key, resolveColor(layoutContext.colorScheme, value)];
        }));
    };

    const resolvedNotStartedColors = resolveGoalColors(notStartedColors);
    let statusColor = resolvedNotStartedColors.statusColor ?? defaultColor;
    let onSegmentColor = resolvedNotStartedColors.onSegmentColor ?? defaultColor;
    let offSegmentColor = resolvedNotStartedColors.offSegmentColor ?? defaultColor;
    let iconColor = resolvedNotStartedColors.iconColor ?? defaultColor;
    let iconBackgroundColor = resolvedNotStartedColors.iconBackgroundColor;

    if (value > 0) {
        if (nextTarget) {
            const resolvedInProgressColors = resolveGoalColors(inProgressColors);
            const resolvedNextTargetInProgressColors = resolveGoalColors(nextTarget.inProgressColors);
            statusColor = resolvedNextTargetInProgressColors.statusColor ?? resolvedInProgressColors.statusColor ?? defaultInProgressColor;
            onSegmentColor = resolvedNextTargetInProgressColors.onSegmentColor ?? resolvedInProgressColors.onSegmentColor ?? defaultInProgressSegmentColor;
            offSegmentColor = resolvedNextTargetInProgressColors.offSegmentColor ?? resolvedInProgressColors.offSegmentColor ?? offSegmentColor;
            iconColor = resolvedNextTargetInProgressColors.iconColor ?? resolvedInProgressColors.iconColor ?? defaultInProgressColor;
            iconBackgroundColor = resolvedNextTargetInProgressColors.iconBackgroundColor ?? resolvedInProgressColors.iconBackgroundColor;
        } else if (maxTargetMet && !nextTarget) {
            const resolvedCompletedColors = resolveGoalColors(completedColors);
            statusColor = resolvedCompletedColors.statusColor ?? defaultCompletedColor;
            onSegmentColor = resolvedCompletedColors.onSegmentColor ?? defaultCompletedSegmentColor;
            offSegmentColor = resolvedCompletedColors.offSegmentColor ?? offSegmentColor;
            iconColor = resolvedCompletedColors.iconColor ?? defaultCompletedColor;
            iconBackgroundColor = resolvedCompletedColors.iconBackgroundColor;
        }
    }

    const data: { value: number, color: string }[] = [];
    for (let i = 1; i <= scaledDenominator; i++) {
        data.push({ value: 1, color: i <= scaledNumerator ? onSegmentColor : offSegmentColor });
    }

    const createChart = (variant?: 'compact') => {
        if (props.progressImage?.src) {
            return <GoalImageChart
                image={props.progressImage}
                variant={variant}
                segmentCount={data.length}
                earnedCount={Math.min(Math.floor(scaledNumerator), data.length)}
                onSegmentColor={onSegmentColor}
                offSegmentColor={offSegmentColor}
            />;
        }

        return <div className={`mdhui-goal-chart ${variant}`}>
            <ResponsiveContainer>
                <PieChart>
                    <Pie
                        data={data} dataKey="value"
                        cx="50%" cy="50%"
                        innerRadius={variant === 'compact' ? 22 : 30} outerRadius={variant === 'compact' ? 28 : 40}
                        startAngle={450} endAngle={90} paddingAngle={5}
                        isAnimationActive={!loading && scaledNumerator > 0} animationBegin={0} animationDuration={500}
                        strokeWidth={0}
                    >
                        {data.map((entry, index) => <Cell key={index} style={{ fill: entry.color }} />)}
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
            <div className="mdhui-goal-chart-icon-wrapper" style={{ background: iconBackgroundColor }}>
                {<FontAwesomeIcon icon={props.icon ?? faStar} className={`mdhui-goal-chart-icon ${variant}`} style={{ color: iconColor }} />}
            </div>
        </div>;
    };

    const createRatioDisplay = (variant?: 'compact') => {
        return loading
            ? <div className={`mdhui-goal-ratio-loading ${variant}`}>
                <FontAwesomeSvgIcon icon={faArrowsRotate} spin style={{ color: loadingIndicatorColor }} />
            </div>
            : <div className={`mdhui-goal-ratio ${variant}`} style={{ color: statusColor }}>
                {value}<span className={`mdhui-goal-ratio-divider ${variant}`}>/</span>{denominator}
            </div>;
    };

    if (props.variant === 'verbose') {
        const progressBarColor = resolveColor(layoutContext.colorScheme, props.progressBarColor) ?? onSegmentColor;
        const progressBarBackgroundColor = resolveColor(layoutContext.colorScheme, props.progressBarBackgroundColor) ?? offSegmentColor;

        return <div className="mdhui-goal verbose" style={props.style} ref={props.innerRef}>
            <div>
                {createChart('compact')}
                {createRatioDisplay('compact')}
            </div>
            <div className="mdhui-goal-info verbose">
                <div className="mdhui-goal-name verbose">{props.label}</div>
                <div className="mdhui-goal-description">{props.description}</div>
                <div className="mdhui-goal-progress-wrapper">
                    <div className="mdhui-goal-progress-bar-wrapper" style={{ background: progressBarBackgroundColor }}>
                        <div className="mdhui-goal-progress-bar" style={{ width: (value * 100 / props.maxValue) + '%', background: progressBarColor }} />
                    </div>
                    <div className="mdhui-goal-progress-badges">
                        {targetsMinToMax.map((target, index) => {
                            const style = {
                                left: `${(target.targetValue * 100 / props.maxValue)}%`,
                                background: resolveColor(layoutContext.colorScheme, target.color) ?? '#ccc'
                            };
                            return <div key={index} className="mdhui-goal-progress-badge" style={style}></div>;
                        })}
                    </div>
                </div>
            </div>
        </div>;
    }

    if (props.variant === 'compact') {
        return <div className="mdhui-goal compact" style={props.style} ref={props.innerRef}>
            <div>
                {createChart('compact')}
                {createRatioDisplay('compact')}
            </div>
        </div>;
    }

    if (props.variant === 'chart-only') {
        return <div className="mdhui-goal chart-only" style={props.style} ref={props.innerRef}>
            {createChart()}
        </div>;
    }

    return <div className="mdhui-goal" style={props.style} ref={props.innerRef}>
        <div>
            {createChart()}
        </div>
        <div className="mdhui-goal-info">
            {createRatioDisplay()}
            <div className="mdhui-goal-name">{props.label}</div>
        </div>
    </div>;
}

interface GoalImageChartProps {
    image: GoalProgressImage;
    variant?: 'compact';
    segmentCount: number;
    earnedCount: number;
    onSegmentColor: string;
    offSegmentColor: string;
}

function GoalImageChart({
                            image,
                            variant,
                            segmentCount,
                            earnedCount,
                            onSegmentColor,
                            offSegmentColor
                        }: GoalImageChartProps) {
    const [imageDimensions, setImageDimensions] = useState<{ src: string; width: number; height: number }>();
    const [imageLoadError, setImageLoadError] = useState<{ src: string; error: Error }>();
    const [completedImageReveal, setCompletedImageReveal] = useState<{ key: string; phase: 'preparing' | 'transitioning' | 'complete' }>();
    const imageChartClipId = `mdhui-goal-image-${useId().replace(/:/g, '')}`;

    useEffect(() => {
        setImageDimensions(undefined);
        setImageLoadError(undefined);
        setCompletedImageReveal(undefined);

        let cancelled = false;
        const loadedImage = new Image();
        const reportLoadError = (error: Error) => {
            console.error('Goal progress image failed to load; showing earned progress in segment colors.', error);
            setImageLoadError({ src: image.src, error });
        };
        loadedImage.onload = () => {
            if (cancelled) return;
            if (!loadedImage.naturalWidth || !loadedImage.naturalHeight) {
                reportLoadError(new Error('Unable to read dimensions for Goal progress image.'));
                return;
            }
            setImageDimensions({ src: image.src, width: loadedImage.naturalWidth, height: loadedImage.naturalHeight });
        };
        loadedImage.onerror = () => {
            if (cancelled) return;
            reportLoadError(new Error('Unable to load Goal progress image.'));
        };
        loadedImage.src = image.src;

        return () => {
            cancelled = true;
            loadedImage.onload = null;
            loadedImage.onerror = null;
        };
    }, [image.src]);

    const allSegmentsEarned = segmentCount > 0 && earnedCount === segmentCount;
    useEffect(() => {
        if (!allSegmentsEarned) setCompletedImageReveal(undefined);
    }, [allSegmentsEarned]);

    const center = 50;
    const outerRadius = 42;
    const innerRadius = 3.5;
    const dimensions = imageDimensions?.src === image.src ? imageDimensions : undefined;
    const imageFailed = imageLoadError?.src === image.src;
    const imageReady = !imageFailed && !!dimensions;
    const requestedPosition = image.position ?? 50;
    const cropOffset = (Number.isFinite(requestedPosition) ? Math.max(0, Math.min(requestedPosition, 100)) : 50) / 100;
    const imageScale = dimensions ? Math.max(100 / dimensions.width, 100 / dimensions.height) : 1;
    const imageWidth = dimensions ? dimensions.width * imageScale : 100;
    const imageHeight = dimensions ? dimensions.height * imageScale : 100;
    const imageX = -(imageWidth - 100) * cropOffset;
    const imageY = -(imageHeight - 100) * cropOffset;

    const getImageSegmentPath = (index: number) => {
        const pointAt = (radius: number, angle: number) => {
            const radians = angle * Math.PI / 180;
            return `${center + radius * Math.cos(radians)} ${center + radius * Math.sin(radians)}`;
        };

        if (segmentCount === 1) {
            return `M ${pointAt(outerRadius, -90)} A ${outerRadius} ${outerRadius} 0 1 1 ${pointAt(outerRadius, 90)} A ${outerRadius} ${outerRadius} 0 1 1 ${pointAt(outerRadius, -90)} Z M ${pointAt(innerRadius, -90)} A ${innerRadius} ${innerRadius} 0 1 0 ${pointAt(innerRadius, 90)} A ${innerRadius} ${innerRadius} 0 1 0 ${pointAt(innerRadius, -90)} Z`;
        }

        const segmentAngle = 360 / segmentCount;
        const startAngle = -90 + index * segmentAngle;
        const endAngle = -90 + (index + 1) * segmentAngle;
        const largeArc = segmentAngle > 180 ? 1 : 0;

        return `M ${pointAt(outerRadius, startAngle)} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${pointAt(outerRadius, endAngle)} L ${pointAt(innerRadius, endAngle)} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${pointAt(innerRadius, startAngle)} Z`;
    };

    const segmentPaths = Array.from({ length: segmentCount }, (_, index) => getImageSegmentPath(index));
    const isComplete = allSegmentsEarned && (imageReady || imageFailed);
    const completionRevealKey = `${image.src}:${segmentCount}`;
    const completionPhase = completedImageReveal?.key === completionRevealKey ? completedImageReveal.phase : undefined;
    const isPreparingCompletion = isComplete && completionPhase === 'preparing';
    const isRevealingCompletion = isComplete && (!completionPhase || isPreparingCompletion);
    const isTransitioningCompletion = isComplete && completionPhase === 'transitioning';
    const showCompletion = isComplete && !isRevealingCompletion && !isTransitioningCompletion;
    const keepOuterCompletionFade = isPreparingCompletion || isTransitioningCompletion || completionPhase === 'complete';
    const keepCompletionFade = isTransitioningCompletion || completionPhase === 'complete';
    const accessibilityLabel = imageFailed
        ? 'Progress image unavailable; earned segments are shown in the progress color.'
        : image.alt;

    return <div className={`mdhui-goal-chart ${variant}`}>
        <svg
            className={`mdhui-goal-image-chart${isTransitioningCompletion ? ' completion-transition' : ''}`}
            viewBox="0 0 100 100"
            role={accessibilityLabel ? 'img' : undefined}
            aria-label={accessibilityLabel}
            aria-hidden={!accessibilityLabel}
        >
            <defs>
                {segmentPaths.map((path, index) => <clipPath key={index} id={`${imageChartClipId}-segment-${index}`}>
                    <path d={path} />
                </clipPath>)}
                <clipPath id={`${imageChartClipId}-complete`}>
                    <circle cx={center} cy={center} r={outerRadius} />
                </clipPath>
                <linearGradient id={`${imageChartClipId}-ribbon-bevel`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
                    <stop offset="0.4" stopColor="#fff" stopOpacity="0.04" />
                    <stop offset="1" stopColor="#000" stopOpacity="0.16" />
                </linearGradient>
                <filter
                    id={`${imageChartClipId}-ribbon-shadow`}
                    x="-20%" y="-30%" width="140%" height="180%"
                >
                    <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#000" floodOpacity="0.35" />
                </filter>
                <mask
                    id={`${imageChartClipId}-dividers`}
                    x="0" y="0" width="100" height="100"
                    maskUnits="userSpaceOnUse"
                    maskContentUnits="userSpaceOnUse"
                >
                    <circle cx={center} cy={center} r={outerRadius} fill="white" />
                    {segmentCount > 1 && Array.from({ length: segmentCount }, (_, index) => {
                        const radians = (-90 + index * 360 / segmentCount) * Math.PI / 180;
                        return <line
                            key={index}
                            className="mdhui-goal-image-divider"
                            x1={center + innerRadius * Math.cos(radians)}
                            y1={center + innerRadius * Math.sin(radians)}
                            x2={center + outerRadius * Math.cos(radians)}
                            y2={center + outerRadius * Math.sin(radians)}
                            stroke="black"
                            strokeWidth={1.5}
                        />;
                    })}
                </mask>
            </defs>
            {(!isComplete || isRevealingCompletion || isTransitioningCompletion) && <g
                className={imageFailed && isTransitioningCompletion ? 'mdhui-goal-image-failed-progress completion-fade-out' : undefined}
                mask={`url(#${imageChartClipId}-dividers)`}
            >
                {segmentPaths.map((path, index) => <path
                    key={`off-${index}`}
                    d={path}
                    fill={offSegmentColor}
                />)}
                {imageFailed && segmentPaths.slice(0, earnedCount).map((path, index) => <path
                    key={`earned-${index}`}
                    className="mdhui-goal-image-segment"
                    d={path}
                    fill={onSegmentColor}
                    style={{ animationDelay: `${index * 70}ms` }}
                    onAnimationStart={isRevealingCompletion && index === earnedCount - 1
                        ? () => setCompletedImageReveal({ key: completionRevealKey, phase: 'preparing' })
                        : undefined}
                    onAnimationEnd={isRevealingCompletion && index === earnedCount - 1
                        ? () => setCompletedImageReveal({ key: completionRevealKey, phase: 'transitioning' })
                        : undefined}
                />)}
                {imageReady && segmentPaths.slice(0, earnedCount).map((_, index) => <image
                    key={`image-${index}`}
                    className="mdhui-goal-image-segment"
                    href={image.src}
                    x={imageX} y={imageY} width={imageWidth} height={imageHeight}
                    preserveAspectRatio="none"
                    clipPath={`url(#${imageChartClipId}-segment-${index})`}
                    style={{ animationDelay: `${index * 70}ms` }}
                    onAnimationStart={isRevealingCompletion && index === earnedCount - 1
                        ? () => setCompletedImageReveal({ key: completionRevealKey, phase: 'preparing' })
                        : undefined}
                    onAnimationEnd={isRevealingCompletion && index === earnedCount - 1
                        ? () => setCompletedImageReveal({ key: completionRevealKey, phase: 'transitioning' })
                        : undefined}
                />)}
            </g>}
            {(showCompletion || isTransitioningCompletion) && imageReady && <image
                key="complete-image"
                className={`mdhui-goal-image-complete-image${keepCompletionFade ? ' completion-fade-in' : ''}`}
                href={image.src}
                x={imageX} y={imageY} width={imageWidth} height={imageHeight}
                preserveAspectRatio="none"
                clipPath={`url(#${imageChartClipId}-complete)`}
                onAnimationEnd={isTransitioningCompletion && !image.completeText
                    ? () => setCompletedImageReveal({ key: completionRevealKey, phase: 'complete' })
                    : undefined}
            />}
            {(showCompletion || isTransitioningCompletion) && imageFailed && <g
                className={`mdhui-goal-image-unavailable${isTransitioningCompletion ? ' completion-fade-in' : ''}`}
                aria-hidden="true"
                fill="none"
                stroke={onSegmentColor}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                onAnimationEnd={isTransitioningCompletion && !image.completeText
                    ? () => setCompletedImageReveal({ key: completionRevealKey, phase: 'complete' })
                    : undefined}
            >
                <path
                    d="M36 48 C37 46.5 39.2 46.5 41 48 L47.6 54.3 C53.1 47.1 60.7 38.6 67.4 35.7 C69.8 34.7 71.1 35.9 69.5 37.8 C62.6 45.9 56.2 55.8 50.8 64.8 C49.4 67.2 47.1 67.1 45.4 65.2 L36.4 53.3 C35.2 51.7 35.1 49.6 36 48 Z"
                    fill={onSegmentColor}
                    stroke="none"
                />
            </g>}
            {!showCompletion && <circle
                className={`mdhui-goal-image-outline${isTransitioningCompletion ? ' completion-fade-out' : ''}`}
                cx="50" cy="50" r="47"
            />}
            {(showCompletion || isTransitioningCompletion || isPreparingCompletion) && <>
                <circle
                    key="complete-outline"
                    className={`mdhui-goal-image-outline complete${keepOuterCompletionFade ? ' early-completion-fade-in' : ''}`}
                    cx="50" cy="50" r="47"
                    style={{ stroke: onSegmentColor }}
                />
                {(showCompletion || keepCompletionFade) && <circle
                    key="complete-inner-outline"
                    className={`mdhui-goal-image-complete-inner-outline${keepCompletionFade ? ' completion-fade-in' : ''}`}
                    cx="50" cy="50" r="44"
                    stroke={onSegmentColor}
                />}
                {keepOuterCompletionFade && <circle
                    key="outer-shimmer"
                    className="mdhui-goal-image-complete-shimmer outer early-completion-shimmer"
                    cx="50" cy="50" r="47"
                    transform="rotate(-90 50 50)"
                />}
                {keepCompletionFade && <>
                    <circle
                        key="inner-shimmer"
                        className="mdhui-goal-image-complete-shimmer inner"
                        cx="50" cy="50" r="44"
                        transform="rotate(-90 50 50)"
                    />
                </>}
                {(showCompletion || keepCompletionFade) && image.completeText && <g
                    key="complete-ribbon"
                    className="mdhui-goal-image-complete-ribbon"
                    transform="rotate(-6 53 81.5)"
                >
                    <g
                        className={`mdhui-goal-image-complete-ribbon-content${keepCompletionFade ? ' completion-pop-in' : ''}`}
                        onAnimationEnd={isTransitioningCompletion ? event => {
                            if (event.target === event.currentTarget) {
                                setCompletedImageReveal({ key: completionRevealKey, phase: 'complete' });
                            }
                        } : undefined}
                    >
                        <rect
                            x="23" y="72" width="60" height="19" rx="2.5"
                            fill={onSegmentColor}
                            filter={`url(#${imageChartClipId}-ribbon-shadow)`}
                        />
                        <rect
                            x="23" y="72" width="60" height="19" rx="2.5"
                            fill={`url(#${imageChartClipId}-ribbon-bevel)`}
                        />
                        <path d="M26 72.7 H80" stroke="#fff" strokeWidth="0.7" strokeLinecap="round" opacity="0.35" />
                        <path d="M26 90.2 H80" stroke="#000" strokeWidth="0.7" strokeLinecap="round" opacity="0.2" />
                        <text x="53" y="85" textAnchor="middle">
                            {image.completeText}
                        </text>
                    </g>
                </g>}
            </>}
        </svg>
    </div>;
}