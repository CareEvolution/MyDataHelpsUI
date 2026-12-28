/**
 * @jest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { createResizedCroppedImage } from '../../src/helpers/image';

describe('Image Helper Function Tests', () => {
    describe('createResizedCroppedImage', () => {
        let image: HTMLImageElement;
        let canvas: HTMLCanvasElement;
        let context: CanvasRenderingContext2D;
        let originalCreateElement: typeof document.createElement;

        beforeEach(() => {
            image = {
                crossOrigin: '',
                naturalWidth: 300,
                naturalHeight: 200,
                onload: null,
                onerror: null,
                set src(_value: string) {
                    this.onload?.(new Event('load'));
                }
            } as HTMLImageElement;
            jest.spyOn(window, 'Image').mockImplementation(() => image);

            context = { drawImage: jest.fn() } as unknown as CanvasRenderingContext2D;
            canvas = {
                width: 0,
                height: 0,
                getContext: jest.fn(() => context),
                toDataURL: jest.fn(() => 'data:image/png;base64,resized')
            } as unknown as HTMLCanvasElement;
            originalCreateElement = document.createElement.bind(document);
            jest.spyOn(document, 'createElement').mockImplementation(((tagName: string) =>
                tagName === 'canvas' ? canvas : originalCreateElement(tagName)) as typeof document.createElement);
        });

        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('Should crop a landscape source around the requested position and scale for device pixels.', async () => {
            Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 });

            const result = await createResizedCroppedImage('source.png', 80, 100);

            expect(image.crossOrigin).toBe('anonymous');
            expect(canvas.width).toBe(160);
            expect(canvas.height).toBe(160);
            expect(context.drawImage).toHaveBeenCalledWith(image, 100, 0, 200, 200, 0, 0, 160, 160);
            expect(result).toEqual({
                dataUrl: 'data:image/png;base64,resized',
                sourceWidth: 300,
                sourceHeight: 200,
                cropX: 100,
                cropY: 0,
                cropSize: 200
            });
        });

        it('Should center a portrait source by default and not upscale small images.', async () => {
            Object.defineProperty(image, 'naturalWidth', { value: 100 });
            Object.defineProperty(image, 'naturalHeight', { value: 300 });
            Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 3 });

            const result = await createResizedCroppedImage('source.png', 80);

            expect(canvas.width).toBe(100);
            expect(canvas.height).toBe(100);
            expect(context.drawImage).toHaveBeenCalledWith(image, 0, 100, 100, 100, 0, 0, 100, 100);
            expect(result).toEqual({
                dataUrl: 'data:image/png;base64,resized',
                sourceWidth: 100,
                sourceHeight: 300,
                cropX: 0,
                cropY: 100,
                cropSize: 100
            });
        });

        it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('Should reject invalid target size %s.', async targetSize => {
            await expect(createResizedCroppedImage('source.png', targetSize)).rejects.toThrow('Image target size must be a positive number.');
        });

        it('Should reject when the source image cannot be loaded.', async () => {
            image = {
                crossOrigin: '',
                onload: null,
                onerror: null,
                set src(_value: string) {
                    this.onerror?.(new Event('error'));
                }
            } as HTMLImageElement;
            (window.Image as jest.Mock).mockImplementation(() => image);

            await expect(createResizedCroppedImage('missing.png', 80)).rejects.toThrow('Unable to load image.');
        });
    });
});