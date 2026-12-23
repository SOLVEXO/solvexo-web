import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/storefront/StorefrontContext', () => ({
  useStorefront: () => ({
    store: { storeId: 's1' },
    resolveLink: () => ({ to: '/' }),
  }),
}));
vi.mock('./inlineEdit', async importOriginal => ({ ...(await importOriginal<object>()), useInlineEditActive: () => false, useInlineEdit: () => null }));

import type { Block, Section } from '@/api/services/storefrontTypes';
import { LayoutGridSection } from './LayoutGridSection';
import { ImageBannerSection } from './theme-03-fashion/sections/shared/ImageBannerSection';
import { ImageBannerSection as TechBanner } from './theme-04-tech/sections/shared/ImageBannerSection';
import { FreshcartImageBannerSection } from './theme-06-freshcart/sections/FreshcartImageBannerSection';

afterEach(cleanup);
const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);
const colors = { ink: '#111111', bg: '#ffffff', inkMuted: '#555555', bgAlt: '#eeeeee' } as never;
const sec = (settings: Record<string, unknown>) => ({ _id: 's', type: 'layout_grid', settings } as unknown as Section);
const item = (settings: Record<string, unknown>, i = 0) => ({ _id: `b${i}`, type: 'layout_item', settings } as unknown as Block);

describe('Free Layout over a picture', () => {
  const blocks = [item({ kind: 'text', column: 1, text: 'Best sellers' }), item({ kind: 'button', column: 2, buttonLabel: 'Shop now', buttonStyle: 'solid' }, 1)];

  it('uses the theme text colour when there is no background picture', () => {
    const { getByText } = wrap(<LayoutGridSection section={sec({ columns: 2 })} blocks={blocks} colors={colors} />);
    expect(getByText('Best sellers').style.color).toBe('rgb(17, 17, 17)');
  });

  it('turns the words white by itself when the section has a background picture', () => {
    const { getByText } = wrap(<LayoutGridSection section={sec({ columns: 2, backgroundImageUrl: 'https://cdn.test/a.jpg' })} blocks={blocks} colors={colors} />);
    expect(getByText('Best sellers').style.color).toBe('rgb(255, 255, 255)');
    // the solid button flips to a white pill with dark words
    expect(getByText('Shop now').style.background).toBe('rgb(255, 255, 255)');
  });

  it('lets the seller force dark text even over a picture', () => {
    const { getByText } = wrap(<LayoutGridSection section={sec({ columns: 2, textTone: 'dark', backgroundImageUrl: 'https://cdn.test/a.jpg' })} blocks={blocks} colors={colors} />);
    expect(getByText('Best sellers').style.color).toBe('rgb(17, 17, 17)');
  });

  it('has a white button style for dark pictures', () => {
    const b = [item({ kind: 'button', column: 1, buttonLabel: 'Go', buttonStyle: 'light' })];
    const { getByText } = wrap(<LayoutGridSection section={sec({ columns: 1 })} blocks={b} colors={colors} />);
    expect(getByText('Go').style.background).toBe('rgb(255, 255, 255)');
  });
});

describe('Image banner: small label and a second button', () => {
  const s = { _id: 'x', type: 'image_banner', settings: { imageUrl: 'https://cdn.test/a.jpg', eyebrow: 'Best selling this week', heading: 'Zoom Pegasus', ctaText: 'Shop now', ctaLink: { linkType: 'home' }, ctaText2: 'See all', ctaLink2: { linkType: 'home' } } } as unknown as Section;
  for (const [name, C] of [['fashion', ImageBannerSection], ['tech', TechBanner], ['freshcart', FreshcartImageBannerSection]] as const) {
    it(`${name}: draws the label and both buttons`, () => {
      const { getByText } = wrap(<C section={s} blocks={[]} colors={colors} />);
      expect(getByText('Best selling this week')).toBeTruthy();
      expect(getByText('Shop now')).toBeTruthy();
      expect(getByText('See all')).toBeTruthy();
    });
  }
  it('draws no second button when its text is empty', () => {
    const one = { ...s, settings: { ...s.settings, ctaText2: '' } } as unknown as Section;
    const { queryByText } = wrap(<ImageBannerSection section={one} blocks={[]} colors={colors} />);
    expect(queryByText('See all')).toBeNull();
  });
});

describe('Free Layout: nested groups', () => {
  const grp = (id: string, settings: Record<string, unknown>, blocks: Block[], enabled = true) => ({ _id: id, type: 'group', settings: { column: 1, ...settings }, blocks, enabled } as unknown as Block);
  it('draws a group inside a group, in order, direction and gap', () => {
    const inner = grp('g2', { direction: 'row', gap: 4 }, [item({ kind: 'text', text: 'Inner A' }, 3), item({ kind: 'text', text: 'Inner B' }, 4)]);
    const outer = grp('g1', { direction: 'column', gap: 20 }, [item({ kind: 'text', text: 'Top' }, 1), inner]);
    const { getByText } = wrap(<LayoutGridSection section={sec({ columns: 1 })} blocks={[outer]} colors={colors} />);
    const outerEl = getByText('Top').closest('.lg-group') as HTMLElement;
    expect(outerEl.style.flexDirection).toBe('column');
    expect(outerEl.style.gap).toBe('20px');
    const innerEl = getByText('Inner A').closest('.lg-group') as HTMLElement;
    expect(innerEl.style.flexDirection).toBe('row');
    expect(innerEl.style.gap).toBe('4px');
    expect(innerEl).not.toBe(outerEl);
    expect(innerEl.textContent).toBe('Inner AInner B');
  });
  it('skips hidden children and draws nothing for an empty group', () => {
    const g = grp('g1', {}, [{ ...item({ kind: 'text', text: 'Hidden' }, 1), enabled: false } as Block, item({ kind: 'text', text: 'Shown' }, 2)]);
    const empty = grp('g3', {}, []);
    const { queryByText, container } = wrap(<LayoutGridSection section={sec({ columns: 1 })} blocks={[g, empty]} colors={colors} />);
    expect(queryByText('Hidden')).toBeNull();
    expect(queryByText('Shown')).not.toBeNull();
    expect(container.querySelectorAll('.lg-group').length).toBe(1);
  });
});
