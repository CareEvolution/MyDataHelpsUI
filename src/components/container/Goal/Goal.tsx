import React, { CSSProperties, useContext, useEffect, useId, useRef, useState } from 'react';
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

function GoalImageChart(props: GoalImageChartProps) {
    const { image, variant, segmentCount, earnedCount, onSegmentColor, offSegmentColor } = props;

    const [imageDimensions, setImageDimensions] = useState<{
        src: string;
        width: number;
        height: number;
        image: HTMLImageElement;
    }>();
    const [imageLoadError, setImageLoadError] = useState<{ src: string; error: Error }>();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const segmentRevealStartTimes = useRef(new Map<number, number>());
    const completionStartTime = useRef<number>();
    const imageSegmentCanvasCache = useRef<{
        src: string;
        image: HTMLImageElement;
        width: number;
        height: number;
        segmentCount: number;
        imageX: number;
        imageY: number;
        imageWidth: number;
        imageHeight: number;
        segments: HTMLCanvasElement[];
    }>();
    const previousRevealState = useRef<{
        src: string;
        imageReady: boolean;
        imageFailed: boolean;
        isComplete: boolean;
    }>();

    useEffect(() => {
        setImageDimensions(undefined);
        setImageLoadError(undefined);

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
            setImageDimensions({
                src: image.src,
                width: loadedImage.naturalWidth,
                height: loadedImage.naturalHeight,
                image: loadedImage
            });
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

    const center = 50;
    const outerRadius = 42;
    const innerRadius = 3.5;

    const traceImageSegmentPath = (context: CanvasRenderingContext2D, index: number) => {
        context.beginPath();

        if (segmentCount === 1) {
            context.arc(center, center, outerRadius, 0, Math.PI * 2);
            context.moveTo(center + innerRadius, center);
            context.arc(center, center, innerRadius, 0, -Math.PI * 2, true);
            return;
        }

        const segmentAngle = Math.PI * 2 / segmentCount;
        const startAngle = -Math.PI / 2 + index * segmentAngle;
        const endAngle = startAngle + segmentAngle;

        context.moveTo(
            center + outerRadius * Math.cos(startAngle),
            center + outerRadius * Math.sin(startAngle)
        );
        context.arc(center, center, outerRadius, startAngle, endAngle);
        context.lineTo(
            center + innerRadius * Math.cos(endAngle),
            center + innerRadius * Math.sin(endAngle)
        );
        context.arc(center, center, innerRadius, endAngle, startAngle, true);
        context.closePath();
    };

    const dimensions = imageDimensions?.src === image.src ? imageDimensions : undefined;
    const imageFailed = imageLoadError?.src === image.src;
    const imageReady = !!dimensions && !imageFailed;

    const requestedPosition = image.position ?? 50;
    const cropOffset = (Number.isFinite(requestedPosition) ? Math.max(0, Math.min(requestedPosition, 100)) : 50) / 100;
    const imageScale = dimensions ? Math.max(100 / dimensions.width, 100 / dimensions.height) : 1;
    const imageWidth = dimensions ? dimensions.width * imageScale : 100;
    const imageHeight = dimensions ? dimensions.height * imageScale : 100;
    const imageX = -(imageWidth - 100) * cropOffset;
    const imageY = -(imageHeight - 100) * cropOffset;

    const isComplete = segmentCount > 0 && earnedCount === segmentCount && (imageReady || imageFailed);

    const accessibilityLabel = imageFailed
        ? 'Progress image unavailable; earned segments are shown in the progress color.'
        : image.alt;

    const segmentRevealDurationMs = 280;
    const segmentRevealStaggerMs = 70;
    const completionArtworkDelayMs = 80;
    const finalSegmentDelayMs = Math.max(0, earnedCount - 1) * segmentRevealStaggerMs;
    const completionTransitionDelayMs = finalSegmentDelayMs + segmentRevealDurationMs;

    const completionTransitionDelay = `${completionTransitionDelayMs}ms`;
    const completionArtworkDelay = `${completionTransitionDelayMs + completionArtworkDelayMs}ms`;

    const imageChartClipId = `mdhui-goal-image-${useId().replace(/:/g, '')}`;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        if (!context) {
            console.error('Unable to render Goal progress image: 2D canvas is unavailable.');
            return;
        }

        const getResolvedCanvasColor = (color: string) => {
            const previousColor = canvas.style.color;
            canvas.style.color = color;
            const resolvedColor = window.getComputedStyle(canvas).color;
            canvas.style.color = previousColor;
            return resolvedColor;
        };
        const resolvedOnSegmentColor = getResolvedCanvasColor(onSegmentColor);
        const resolvedOffSegmentColor = getResolvedCanvasColor(offSegmentColor);

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        const revealDurationMs = prefersReducedMotion ? 1 : segmentRevealDurationMs;
        const revealStaggerMs = prefersReducedMotion ? 0 : segmentRevealStaggerMs;
        const now = performance.now();
        const previous = previousRevealState.current;
        const hasImageState = imageReady || imageFailed;
        const previousHadImageState = previous?.imageReady || previous?.imageFailed || false;
        const newRevealSequence = !previous
            || previous.src !== image.src
            || (hasImageState && !previousHadImageState);

        if (newRevealSequence) {
            segmentRevealStartTimes.current.clear();
            if (hasImageState) {
                for (let index = 0; index < earnedCount; index++) {
                    segmentRevealStartTimes.current.set(index, now + index * revealStaggerMs);
                }
            }
        } else {
            for (let index = 0; index < earnedCount; index++) {
                if (!segmentRevealStartTimes.current.has(index)) {
                    segmentRevealStartTimes.current.set(index, now + index * revealStaggerMs);
                }
            }
            for (const index of segmentRevealStartTimes.current.keys()) {
                if (index >= earnedCount) segmentRevealStartTimes.current.delete(index);
            }
        }

        if (isComplete && !previous?.isComplete) {
            completionStartTime.current = now;
        } else if (!isComplete) {
            completionStartTime.current = undefined;
        }

        previousRevealState.current = {
            src: image.src,
            imageReady,
            imageFailed,
            isComplete
        };

        const bounds = canvas.getBoundingClientRect();
        const pixelRatio = window.devicePixelRatio || 1;
        const canvasWidth = Math.max(1, Math.round((bounds.width || 100) * pixelRatio));
        const canvasHeight = Math.max(1, Math.round((bounds.height || 100) * pixelRatio));
        if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
        if (canvas.height !== canvasHeight) canvas.height = canvasHeight;

        const scaleX = canvasWidth / 100;
        const scaleY = canvasHeight / 100;
        context.setTransform(scaleX, 0, 0, scaleY, 0, 0);

        if (imageReady && dimensions) {
            const cachedSegments = imageSegmentCanvasCache.current;
            const cacheMatches = cachedSegments
                && cachedSegments.src === image.src
                && cachedSegments.image === dimensions.image
                && cachedSegments.width === canvasWidth
                && cachedSegments.height === canvasHeight
                && cachedSegments.segmentCount === segmentCount
                && cachedSegments.imageX === imageX
                && cachedSegments.imageY === imageY
                && cachedSegments.imageWidth === imageWidth
                && cachedSegments.imageHeight === imageHeight;

            if (!cacheMatches) {
                const segments: HTMLCanvasElement[] = [];
                for (let index = 0; index < segmentCount; index++) {
                    const segmentCanvas = document.createElement('canvas');
                    segmentCanvas.width = canvasWidth;
                    segmentCanvas.height = canvasHeight;
                    const segmentContext = segmentCanvas.getContext('2d');
                    if (!segmentContext) {
                        console.error('Unable to render Goal progress image: 2D canvas is unavailable.');
                        return;
                    }

                    segmentContext.setTransform(scaleX, 0, 0, scaleY, 0, 0);
                    traceImageSegmentPath(segmentContext, index);
                    segmentContext.clip();
                    segmentContext.drawImage(dimensions.image, imageX, imageY, imageWidth, imageHeight);
                    segments.push(segmentCanvas);
                }

                imageSegmentCanvasCache.current = {
                    src: image.src,
                    image: dimensions.image,
                    width: canvasWidth,
                    height: canvasHeight,
                    segmentCount,
                    imageX,
                    imageY,
                    imageWidth,
                    imageHeight,
                    segments
                };
            }
        } else {
            imageSegmentCanvasCache.current = undefined;
        }

        const imageSegmentCanvases = imageSegmentCanvasCache.current?.segments ?? [];
        let frameId: number | undefined;
        const drawFrame = (time: number) => {
            context.clearRect(0, 0, 100, 100);

            for (let index = 0; index < segmentCount; index++) {
                traceImageSegmentPath(context, index);
                context.fillStyle = resolvedOffSegmentColor;
                context.fill();
            }

            let lastRevealEndTime = time;
            for (let index = 0; index < earnedCount; index++) {
                const startTime = segmentRevealStartTimes.current.get(index);
                if (startTime === undefined) continue;

                const linearProgress = prefersReducedMotion
                    ? 1
                    : Math.min(1, Math.max(0, (time - startTime) / revealDurationMs));
                const progress = 1 - Math.pow(1 - linearProgress, 3);
                lastRevealEndTime = Math.max(lastRevealEndTime, startTime + revealDurationMs);
                if (progress === 0) continue;

                context.save();
                if (imageReady) {
                    context.globalAlpha = progress;
                    const segmentCanvas = imageSegmentCanvases[index];
                    if (segmentCanvas) context.drawImage(segmentCanvas, 0, 0, 100, 100);
                } else if (imageFailed) {
                    traceImageSegmentPath(context, index);
                    context.globalAlpha = progress;
                    context.fillStyle = resolvedOnSegmentColor;
                    context.fill();
                }
                context.restore();
            }

            let dividerCutoutOpacity = 1;
            const completionStart = completionStartTime.current;
            if (isComplete) {
                if (prefersReducedMotion) {
                    dividerCutoutOpacity = 0;
                } else if (completionStart !== undefined) {
                    const fadeElapsed = time - completionStart - completionTransitionDelayMs;
                    const linearFadeProgress = Math.min(1, Math.max(0, fadeElapsed / 400));
                    const fadeProgress = 1 - Math.pow(1 - linearFadeProgress, 3);
                    dividerCutoutOpacity = 1 - fadeProgress;
                }
            }

            if (segmentCount > 1 && dividerCutoutOpacity > 0) {
                context.save();
                context.globalCompositeOperation = 'destination-out';
                context.globalAlpha = dividerCutoutOpacity;
                context.lineWidth = 1.5;
                context.beginPath();
                for (let index = 0; index < segmentCount; index++) {
                    const angle = (-90 + index * 360 / segmentCount) * Math.PI / 180;
                    context.moveTo(
                        center + innerRadius * Math.cos(angle),
                        center + innerRadius * Math.sin(angle)
                    );
                    context.lineTo(
                        center + outerRadius * Math.cos(angle),
                        center + outerRadius * Math.sin(angle)
                    );
                }
                context.stroke();
                context.restore();
            }

            const dividerFadeEndTime = completionStart === undefined
                ? time
                : completionStart + completionTransitionDelayMs + 400;
            const shouldContinueAnimating = !prefersReducedMotion
                && (time < lastRevealEndTime || (isComplete && time < dividerFadeEndTime));
            if (shouldContinueAnimating) {
                frameId = requestAnimationFrame(drawFrame);
            }
        };

        drawFrame(now);
        return () => {
            if (frameId !== undefined) cancelAnimationFrame(frameId);
        };
    }, [
        completionTransitionDelayMs,
        dimensions,
        earnedCount,
        image.src,
        imageFailed,
        imageReady,
        imageX,
        imageY,
        imageWidth,
        imageHeight,
        isComplete,
        offSegmentColor,
        onSegmentColor,
        segmentCount,
        segmentRevealDurationMs,
        segmentRevealStaggerMs,
        variant
    ]);

    const renderCompletedImage = () => {
        return <>
            <defs>
                <clipPath id={`${imageChartClipId}-complete`}>
                    <circle cx={center} cy={center} r={outerRadius} />
                </clipPath>
            </defs>
            <image
                key="complete-image"
                className="mdhui-goal-image-complete-image completion-fade-in"
                href={image.src}
                x={imageX} y={imageY} width={imageWidth} height={imageHeight}
                preserveAspectRatio="none"
                clipPath={`url(#${imageChartClipId}-complete)`}
                style={{ animationDelay: completionArtworkDelay }}
            />
        </>;
    };

    const renderFailureCheckmark = () => {
        return <g
            className="mdhui-goal-image-unavailable completion-fade-in"
            aria-hidden="true"
            fill="none"
            stroke={onSegmentColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ animationDelay: completionArtworkDelay }}
        >
            <path
                d="M36 48 C37 46.5 39.2 46.5 41 48 L47.6 54.3 C53.1 47.1 60.7 38.6 67.4 35.7 C69.8 34.7 71.1 35.9 69.5 37.8 C62.6 45.9 56.2 55.8 50.8 64.8 C49.4 67.2 47.1 67.1 45.4 65.2 L36.4 53.3 C35.2 51.7 35.1 49.6 36 48 Z"
                fill={onSegmentColor}
                stroke="none"
            />
        </g>;
    };

    const renderProgressOutline = () => {
        return <circle
            className={`mdhui-goal-image-outline${isComplete ? ' completion-fade-out' : ''}`}
            cx="50" cy="50" r="47"
            style={isComplete ? { animationDelay: completionTransitionDelay } : undefined}
        />;
    };

    const renderCompletionRings = () => {
        const completionRingAnimationDelay = `${finalSegmentDelayMs + 80}ms`;

        return <>
            <circle
                key="complete-outline"
                className="mdhui-goal-image-outline complete early-completion-fade-in"
                cx="50" cy="50" r="47"
                style={{ stroke: onSegmentColor, animationDelay: completionRingAnimationDelay }}
            />
            <circle
                key="complete-inner-outline"
                className="mdhui-goal-image-complete-inner-outline completion-fade-in"
                cx="50" cy="50" r="44"
                stroke={onSegmentColor}
                style={{ animationDelay: completionRingAnimationDelay }}
            />
            <circle
                key="outer-shimmer"
                className="mdhui-goal-image-complete-shimmer outer"
                cx="50" cy="50" r="47"
                transform="rotate(-90 50 50)"
                style={{ animationDelay: completionRingAnimationDelay }}
            />
            <circle
                key="inner-shimmer"
                className="mdhui-goal-image-complete-shimmer inner"
                cx="50" cy="50" r="44"
                transform="rotate(-90 50 50)"
                style={{ animationDelay: completionRingAnimationDelay }}
            />
        </>;
    };

    const renderCompletionRibbon = () => {
        const ribbonAnimationDelay = `${completionTransitionDelayMs + 400}ms`;

        return <>
            <defs>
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
            </defs>
            <g
                key="complete-ribbon"
                className="mdhui-goal-image-complete-ribbon"
                transform="rotate(-6 53 81.5)"
            >
                <g
                    className="mdhui-goal-image-complete-ribbon-content completion-pop-in"
                    style={{ animationDelay: ribbonAnimationDelay }}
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
            </g>
        </>;
    };

    return <div className={`mdhui-goal-chart ${variant}`}>
        <canvas
            ref={canvasRef}
            className={`mdhui-goal-image-canvas${imageFailed && isComplete ? ' mdhui-goal-image-failed-progress completion-fade-out' : ''}`}
            style={imageFailed && isComplete ? { animationDelay: completionTransitionDelay } : undefined}
            aria-hidden="true"
        />
        <svg
            className="mdhui-goal-image-chart"
            viewBox="0 0 100 100"
            role={accessibilityLabel ? 'img' : undefined}
            aria-label={accessibilityLabel}
            aria-hidden={!accessibilityLabel}
        >
            {isComplete && imageReady && renderCompletedImage()}
            {isComplete && imageFailed && renderFailureCheckmark()}
            {renderProgressOutline()}
            {isComplete && renderCompletionRings()}
            {isComplete && image.completeText && renderCompletionRibbon()}
        </svg>
    </div>;
}