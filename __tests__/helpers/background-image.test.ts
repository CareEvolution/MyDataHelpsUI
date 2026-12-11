import { describe, expect, it } from '@jest/globals';
import { getBackgroundImageProps } from '../../src/helpers/background-image';

describe('getBackgroundImageProps', () => {
    it('returns nothing to apply without an image url', () => {
        expect(getBackgroundImageProps(undefined)).toEqual({ style: {} });
        expect(getBackgroundImageProps({ url: '' })).toEqual({ style: {} });
    });

    it('defaults to a centered cover image with no mask', () => {
        expect(getBackgroundImageProps({ url: 'https://example.com/image.png' })).toEqual({
            className: 'mdhui-background-image',
            style: {
                '--mdhui-background-image': 'url("https://example.com/image.png")',
                '--mdhui-background-image-size': 'cover',
                '--mdhui-background-image-position': 'center',
                '--mdhui-background-image-opacity': 1,
                '--mdhui-background-image-mask': 'none'
            }
        });
    });

    it('passes size, position and a clamped opacity through', () => {
        const style = getBackgroundImageProps({ url: 'a.png', size: 'contain', position: 'right center', opacity: 3 }).style as any;
        expect(style['--mdhui-background-image-size']).toBe('contain');
        expect(style['--mdhui-background-image-position']).toBe('right center');
        expect(style['--mdhui-background-image-opacity']).toBe(1);
    });

    it('escapes quotes so the url cannot end early', () => {
        const style = getBackgroundImageProps({ url: 'a.png") , url("b.png' }).style as any;
        expect(style['--mdhui-background-image']).toBe('url("a.png%22) , url(%22b.png")');
    });

    it('builds an opacity mask from the gradient stops', () => {
        const style = getBackgroundImageProps({
            url: 'a.png',
            mask: { type: 'linear', angle: 90, stops: [{ position: 20, opacity: 0 }, { position: 60, opacity: 1.5 }] }
        }).style as any;
        expect(style['--mdhui-background-image-mask']).toBe('linear-gradient(90deg, rgba(0, 0, 0, 0) 20%, rgba(0, 0, 0, 1) 60%)');
    });

    it('skips a mask that does not have two usable stops', () => {
        const style = getBackgroundImageProps({
            url: 'a.png',
            mask: { type: 'linear', angle: 90, stops: [{ position: 20, opacity: 0 }, { position: NaN, opacity: 1 }] }
        }).style as any;
        expect(style['--mdhui-background-image-mask']).toBe('none');
    });

    it('skips a mask with no stops', () => {
        const style = getBackgroundImageProps({ url: 'a.png', mask: { type: 'linear', angle: 90 } as any }).style as any;
        expect(style['--mdhui-background-image-mask']).toBe('none');
    });
});
