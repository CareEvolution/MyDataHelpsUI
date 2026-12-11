/**
 * @jest-environment jsdom
 */
import React from 'react';
import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react';
import Divider from '../../../../src/components/presentational/Divider/Divider';
import { LayoutContext } from '../../../../src/components/presentational/Layout';

describe('Divider', () => {
    const renderDivider = (element: React.ReactElement, colorScheme: 'light' | 'dark' = 'light') =>
        render(<LayoutContext.Provider value={{ colorScheme } as any}>{element}</LayoutContext.Provider>).container.firstChild as HTMLElement;

    it('keeps the default border color when no color is given', () => {
        const divider = renderDivider(<Divider />);
        expect(divider.className).toBe('mdhui-divider');
        expect(divider.style.borderBottomColor).toBe('');
    });

    it('uses the color for the current color scheme', () => {
        const color = { lightMode: '#112233', darkMode: '#445566' };
        expect(renderDivider(<Divider color={color} />, 'light').style.borderBottomColor).toBe('rgb(17, 34, 51)');
        expect(renderDivider(<Divider color={color} />, 'dark').style.borderBottomColor).toBe('rgb(68, 85, 102)');
    });

    it('applies the class name and style', () => {
        const divider = renderDivider(<Divider className="inset" style={{ margin: '0 16px' }} />);
        expect(divider.className).toBe('mdhui-divider inset');
        expect(divider.style.margin).toBe('0px 16px');
    });
});
