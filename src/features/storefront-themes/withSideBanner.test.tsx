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

  it('can sit on the right, and ignores a non-https picture', () => {
    expect(sideBannerOf({ sideBannerOn: true, sideBannerHeading: 'X', sideBannerPosition: 'right' })?.right).toBe(true);
    expect(sideBannerOf({ sideBannerOn: true, sideBannerImage: 'javascript:alert(1)' })).toBeNull();
  });
});
