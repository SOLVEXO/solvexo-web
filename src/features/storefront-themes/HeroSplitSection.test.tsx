import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/storefront/StorefrontContext', () => ({
  useStorefront: () => ({ store: { storeId: 's1' }, resolveLink: () => ({ to: '/' }) }),
}));
vi.mock('./inlineEdit', async importOriginal => ({ ...(await importOriginal<object>()), useInlineEditActive: () => false, useInlineEdit: () => null }));

import type { Block, Section } from '@/api/services/storefrontTypes';
import { HeroSplitSection } from './HeroSplitSection';

afterEach(cleanup);
const colors = { ink: '#111111', bg: '#ffffff' };
const sec = (settings: Record<string, unknown>) => ({ _id: 's', type: 'hero_split', settings } as unknown as Section);
const slide = (settings: Record<string, unknown>, i = 0) => ({ _id: `h${i}`, type: 'hero_slide', settings: { imageUrl: 'https://cdn.test/a.jpg', ...settings } } as unknown as Block);
const banner = (settings: Record<string, unknown>, i = 0) => ({ _id: `p${i}`, type: 'promo_card', settings } as unknown as Block);
const view = (settings: Record<string, unknown>, blocks: Block[]) => render(<MemoryRouter><HeroSplitSection section={sec(settings)} blocks={blocks} colors={colors} /></MemoryRouter>);
const wrap = (c: HTMLElement) => c.querySelector('.hs-wrap') as HTMLElement;

describe('HeroSplitSection', () => {
  it('renders nothing without slides or banners', () => {
    const { container } = view({}, []);
    expect(container.querySelector('.hs-wrap')).toBeNull();
  });

  it('shows the first banners only, as many as the seller asked for', () => {
    const { container, queryByText } = view({ sideCount: 2 }, [slide({ heading: 'S' }), banner({ heading: 'B1' }, 1), banner({ heading: 'B2' }, 2), banner({ heading: 'B3' }, 3)]);
    expect(queryByText('B1')).not.toBeNull();
    expect(queryByText('B2')).not.toBeNull();
    expect(queryByText('B3')).toBeNull();
    expect(container.querySelectorAll('.hs-side > *').length).toBe(2);
  });

  it('puts banners with the same number into one spot', () => {
    const { container } = view({ sideCount: 3 }, [slide({}), banner({ slot: '1', heading: 'A' }, 1), banner({ slot: '1', heading: 'B' }, 2), banner({ slot: 'auto', heading: 'C' }, 3)]);
    expect(container.querySelectorAll('.hs-side > *').length).toBe(2);
  });

  it('applies the banner text colour to the heading itself', () => {
    const { getByText } = view({}, [slide({}), banner({ heading: 'Sale', textColor: '#ff0000' }, 1)]);
    expect(getByText('Sale').style.color).toBe('rgb(255, 0, 0)');
  });

  it('uses a fixed height by default and the picture height with "Adapt to image"', () => {
    const fixed = view({ heightPreset: 'large' }, [slide({})]);
    expect(wrap(fixed.container).style.getPropertyValue('--hs-h')).toBe('580px');
    expect(wrap(fixed.container).className).not.toContain('hs-adapt');
    cleanup();
    const adapt = view({ heightPreset: 'adapt' }, [slide({})]);
    expect(wrap(adapt.container).className).toContain('hs-adapt');
  });

  it('keeps the old pixel height of sections saved before the presets existed', () => {
    const { container } = view({ height: 520, mobileHeight: 280 }, [slide({})]);
    expect(wrap(container).style.getPropertyValue('--hs-h')).toBe('520px');
    expect(wrap(container).style.getPropertyValue('--hs-mh')).toBe('280px');
  });

  it('has its own phone height, which can follow the picture or sit below the image', () => {
    const a = view({ mobileHeightPreset: 'custom', mobileCustomHeight: 350, mobileTextLayout: 'below' }, [slide({})]);
    expect(wrap(a.container).style.getPropertyValue('--hs-mh')).toBe('350px');
    expect(wrap(a.container).className).toContain('hs-below');
    cleanup();
    const b = view({ mobileHeightPreset: 'adapt' }, [slide({})]);
    expect(wrap(b.container).className).toContain('hs-madapt');
  });

  it('draws no text for an "image only" slide and follows the text position and width', () => {
    const only = view({}, [slide({ imageOnly: true, heading: 'Hidden' })]);
    expect(only.queryByText('Hidden')).toBeNull();
    cleanup();
    const { container } = view({}, [slide({ heading: 'Hi', contentPosition: 'bottom', contentWidth: 'narrow', contentAlign: 'center' })]);
    const copy = container.querySelector('.hs-copy') as HTMLElement;
    expect(copy.style.justifyContent).toBe('flex-end');
    expect(copy.style.maxWidth).toBe('45%');
  });

  it('switches the transition, the arrow style and the pagination', () => {
    const blocks = [slide({}), slide({}, 1)];
    const a = view({ transition: 'fade', arrowStyle: 'square', pagination: 'counter' }, blocks);
    expect(a.container.querySelector('.hs-arrow-square')).not.toBeNull();
    expect(a.container.textContent).toContain('1 / 2');
    expect((a.container.querySelector('.hs-slide') as HTMLElement).style.transition).toContain('opacity');
    cleanup();
    const b = view({ transition: 'slide', pagination: 'none', showArrows: false }, blocks);
    expect(b.container.querySelector('.hs-arrow')).toBeNull();
    expect(b.container.querySelector('.hs-pager')).toBeNull();
  });

  it('is full screen when the seller picks it, and contained otherwise', () => {
    const full = view({ bannerWidth: 'screen' }, [slide({})]);
    expect((wrap(full.container).parentElement as HTMLElement).style.width).toBe('100vw');
    cleanup();
    const contained = view({}, [slide({})]);
    expect((wrap(contained.container).parentElement as HTMLElement).style.width).toBe('');
  });
});
