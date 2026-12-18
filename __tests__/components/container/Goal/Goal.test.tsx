/**
 * @jest-environment jsdom
 */
import { beforeEach, describe, expect, it } from '@jest/globals';
import React from 'react';
import { render, waitFor } from '@testing-library/react';
import type { EventName } from '@careevolution/mydatahelps-js';
import Goal, { GoalProps } from '../../../../src/components/container/Goal/Goal';
import { createResizedCroppedImage } from '../../../../src/helpers';

jest.mock('../../../../src/helpers', () => ({
    createResizedCroppedImage: jest.fn(),
    resolveColor: (_scheme: string, color: unknown) => color,
    useInitializeView: (initialize: (events: EventName[]) => void) => {
        const React = jest.requireActual('react');
        React.useEffect(() => initialize([]), []);
    }
}));

jest.mock('../../../../src/components/presentational', () => {
    const React = jest.requireActual('react');
    return { LayoutContext: React.createContext({ colorScheme: 'light' }) };
});

jest.mock('../../../../src/components/container/Goal/Goal.previewData', () => ({
    createPreviewValueProvider: jest.fn()
}));

jest.mock('recharts', () => {
    const React = jest.requireActual('react');
    return {
        ResponsiveContainer: ({ children }: { children: React.ReactNode }) => children,
        PieChart: ({ children }: { children: React.ReactNode }) => React.createElement('svg', null, children),
        Pie: ({ data, children }: { data: unknown[], children: React.ReactElement[] }) =>
            React.createElement('g', { 'data-testid': 'goal-pie', 'data-segments': data.length },
                children.map((child, index) => React.cloneElement(child, { key: index }))),
        Cell: ({ style }: { style?: React.CSSProperties }) =>
            React.createElement('path', { 'data-testid': 'goal-segment', style })
    };
});

const createResizedCroppedImageMock = createResizedCroppedImage as jest.Mock;
const croppedImage = {
    dataUrl: 'data:image/png;base64,cropped',
    sourceWidth: 300,
    sourceHeight: 200,
    cropX: 100,
    cropY: 0,
    cropSize: 200
};

function goalProps(value: number): GoalProps {
    return {
        label: 'Goal',
        targetValue: 3,
        maxValue: 3,
        valueProvider: {
            type: 'static integer' as const,
            getValue: jest.fn().mockResolvedValue(value),
            getKey: jest.fn(() => 'value')
        }
    };
}

describe('Goal rendering', () => {
    beforeEach(() => {
        createResizedCroppedImageMock.mockReset();
        createResizedCroppedImageMock.mockResolvedValue(croppedImage);
    });

    it('Should render progress as segments when no progress image is supplied.', async () => {
        const { container } = render(<Goal {...goalProps(2)} />);

        await waitFor(() => expect(container.querySelector('.mdhui-goal-ratio')?.textContent).toBe('2/3'));

        expect(container.querySelector('[data-testid="goal-pie"]')?.getAttribute('data-segments')).toBe('3');
        expect(container.querySelector('.mdhui-goal-image-chart')).toBeNull();
        expect(createResizedCroppedImageMock).not.toHaveBeenCalled();
    });

    it('Should render progress as an image-based pie when a progress image is supplied.', async () => {
        const { container } = render(<Goal {...goalProps(2)} progressImage={{ src: 'progress.png' }} />);

        await waitFor(() => expect(container.querySelector('.mdhui-goal-ratio')?.textContent).toBe('2/3'));

        expect(container.querySelector('[data-testid="goal-pie"]')).toBeNull();
        expect(container.querySelector('.mdhui-goal-image-chart')).not.toBeNull();
        expect(container.querySelectorAll('.mdhui-goal-image-chart clipPath[id*="-segment-"]')).toHaveLength(3);
        expect(createResizedCroppedImageMock).toHaveBeenCalledWith('progress.png', 80, undefined);
    });

    it('Should use the supplied crop position and a static crop for completed image rendering.', async () => {
        const { container } = render(<Goal
            {...goalProps(3)}
            progressImage={{
                src: 'progress.png',
                alt: 'Progress artwork',
                position: 100,
                completeText: 'Complete!',
                useStaticCropOnCompletion: true
            }}
        />);

        await waitFor(() => expect(container.querySelector('.mdhui-goal-image-complete-image')).not.toBeNull());

        expect(createResizedCroppedImageMock).toHaveBeenCalledWith('progress.png', 80, 100);
        expect(container.querySelector('.mdhui-goal-image-chart')?.getAttribute('aria-label')).toBe('Progress artwork');

        const completeImage = container.querySelector('.mdhui-goal-image-complete-image');
        expect(completeImage?.getAttribute('href')).toBe(croppedImage.dataUrl);
        expect(completeImage?.getAttribute('x')).toBe('0');
        expect(completeImage?.getAttribute('y')).toBe('0');
        expect(completeImage?.getAttribute('width')).toBe('100');
        expect(completeImage?.getAttribute('height')).toBe('100');
        expect(container.querySelector('.mdhui-goal-image-complete-ribbon text')?.textContent).toBe('Complete!');
    });

    it('Should position the original source crop when static completion cropping is disabled.', async () => {
        const { container } = render(<Goal
            {...goalProps(3)}
            progressImage={{ src: 'progress.png', position: 100 }}
        />);

        await waitFor(() => expect(container.querySelector('.mdhui-goal-image-complete-image')).not.toBeNull());

        const completeImage = container.querySelector('.mdhui-goal-image-complete-image');
        expect(completeImage?.getAttribute('href')).toBe('progress.png');
        expect(completeImage?.getAttribute('x')).toBe('-50');
        expect(completeImage?.getAttribute('y')).toBe('0');
        expect(completeImage?.getAttribute('width')).toBe('150');
        expect(completeImage?.getAttribute('height')).toBe('100');
    });

    it('Should expose chart-only progress accessibly and omit the value while loading.', async () => {
        let resolveValue!: (value: number) => void;
        const props = goalProps(2);
        props.valueProvider.getValue = () => new Promise(resolve => {
            resolveValue = resolve;
        });

        const { container } = render(<Goal {...props} variant="chart-only" />);
        const progressbar = container.querySelector('[role="progressbar"]');

        expect(progressbar?.getAttribute('aria-label')).toBe('Goal');
        expect(progressbar?.getAttribute('aria-valuemin')).toBe('0');
        expect(progressbar?.getAttribute('aria-valuemax')).toBe('3');
        expect(progressbar?.hasAttribute('aria-valuenow')).toBe(false);
        expect(progressbar?.getAttribute('aria-busy')).toBe('true');

        resolveValue(2);

        await waitFor(() => {
            expect(progressbar?.getAttribute('aria-valuenow')).toBe('2');
            expect(progressbar?.getAttribute('aria-busy')).toBe('false');
        });
    });
});
