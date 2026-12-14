import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/storefront/StorefrontContext', () => ({
  useStorefront: () => ({ resolveLink: () => ({ to: '/collections/sale' }) }),
}));

import { WithSideBanner, sideBannerOf } from './WithSideBanner';

afterEach(cleanup);
const colors = { ink: '#111111', bgAlt: '#eeeeee' };
const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);
const probe = (s: Record<string, unknown>) => <div data-testid="grid" data-cols={String(s.columns)}>products</div>;

describe('Featured Products side banner', () => {
  it('draws only the products when the switch is off', () => {
    const { getByTestId, queryByText } = wrap(<WithSideBanner settings={{ columns: 4, sideBannerHeading: 'Hello', sideBannerButton: 'Go' }} colors={colors} render={probe} />);
    expect(getByTestId('grid').getAttribute('data-cols')).toBe('4');
    expect(queryByText('Hello')).toBeNull();
  });

  it('adds the tile and takes one column away from the grid', () => {
    const { getByTestId, getByText } = wrap(<WithSideBanner settings={{ columns: 4, sideBannerOn: true, sideBannerHeading: 'Play with Passion', sideBannerButton: 'Shop Collection', sideBannerLink: { linkType: 'home' }, sideBannerImage: 'https://cdn.test/a.jpg' }} colors={colors} render={probe} />);
    expect(getByTestId('grid').getAttribute('data-cols')).toBe('3');
    expect(getByText('Play with Passion')).toBeTruthy();
    expect(getByText('Shop Collection').closest('a')?.getAttribute('href')).toBe('/collections/sale');
  });

  it('never goes below one column', () => {
    const { getByTestId } = wrap(<WithSideBanner settings={{ columns: 1, sideBannerOn: true, sideBannerHeading: 'X' }} colors={colors} render={probe} />);
    expect(getByTestId('grid').getAttribute('data-cols')).toBe('1');
  });

  it('takes as many columns as the seller sets for the banner', () => {
    const { getByTestId } = wrap(<WithSideBanner settings={{ columns: 5, sideBannerOn: true, sideBannerHeading: 'X', sideBannerSpan: 2 }} colors={colors} render={probe} />);
    expect(getByTestId('grid').getAttribute('data-cols')).toBe('3');
  });

  it('keeps every column for the products when the banner sits above or below', () => {
    const { getByTestId } = wrap(<WithSideBanner settings={{ columns: 4, sideBannerOn: true, sideBannerHeading: 'X', sideBannerPosition: 'top' }} colors={colors} render={probe} />);
    expect(getByTestId('grid').getAttribute('data-cols')).toBe('4');
  });

  it('draws the label, text and two buttons, and the theme look', () => {
    const { getByText } = wrap(<WithSideBanner settings={{ columns: 4, sideBannerOn: true, sideBannerEyebrow: 'NEW', sideBannerHeading: 'H', sideBannerText: 'Body text', sideBannerButton: 'One', sideBannerLink: { linkType: 'home' }, sideBannerButton2: 'Two', sideBannerLink2: { linkType: 'home' } }} colors={colors} look={{ buttonRadius: '0px' }} render={probe} />);
    expect(getByText('NEW')).toBeTruthy();
    expect(getByText('Body text')).toBeTruthy();
    expect(getByText('Two').closest('a')).toBeTruthy();
    expect((getByText('One') as HTMLElement).style.borderRadius).toBe('0px');
  });

  it('hides the banner on phones only when asked, and ignores bad colours', () => {
    const { getByText } = wrap(<WithSideBanner settings={{ columns: 4, sideBannerOn: true, sideBannerHeading: 'Hid', sideBannerMobile: 'hide', sideBannerBg: 'red; x', sideBannerTextColor: '#ff0000' }} colors={colors} render={probe} />);
    const box = getByText('Hid').parentElement as HTMLElement;
    expect(box.className).toContain('max-md:hidden');
    expect(box.style.background).not.toContain('red');
    expect(box.style.color).toBe('rgb(255, 0, 0)');
  });

  it('can sit on the right, and ignores a non-https picture', () => {
    expect(sideBannerOf({ sideBannerOn: true, sideBannerHeading: 'X', sideBannerPosition: 'right' })?.right).toBe(true);
    expect(sideBannerOf({ sideBannerOn: true, sideBannerImage: 'javascript:alert(1)' })).toBeNull();
  });
});
