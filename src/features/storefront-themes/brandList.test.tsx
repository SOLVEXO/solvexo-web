import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import type { Block } from '@/api/services/storefrontTypes';
import { BrandListBody, type BrandListBase } from './brandList';

const blocks = [1, 2, 3].map(i => ({ _id: 'b' + i, type: 'logo_item', settings: { imageUrl: `https://x.test/${i}.png`, alt: 'Brand ' + i } })) as unknown as Block[];
const base: BrandListBase = { layout: 'row', radius: '8px', line: '#ddd' };
const wrap = (_b: Block, img: React.ReactNode) => img;
const html = (settings: Record<string, any>, b: BrandListBase = base) => render(<BrandListBody settings={settings} blocks={blocks} base={b} wrap={wrap} />).container;

describe('BrandListBody', () => {
  it('shows brands in their own colour unless grayscale is switched on', () => {
    expect(html({}).querySelector('.sxbl-gray')).toBeNull();
    expect(html({ grayscale: true }).querySelector('.sxbl-gray')).not.toBeNull();
  });
  it('keeps the theme default layout, and the seller can change it', () => {
    expect(html({}).querySelector('.grid')).toBeNull();
    expect(html({ layout: 'grid', columns: 3 }).querySelector('.grid')).not.toBeNull();
    expect(html({ layout: 'theme' }, { ...base, layout: 'grid' }).querySelector('.grid')).not.toBeNull();
  });
  it('marquee repeats the brands once, hidden from screen readers', () => {
    const c = html({ layout: 'marquee' });
    expect(c.querySelectorAll('img')).toHaveLength(6);
    expect(c.querySelectorAll('[aria-hidden] img')).toHaveLength(3);
  });
  it('applies the seller background and border to each brand', () => {
    const cell = html({ cellBg: 'dark', cellBorder: true }).querySelector('.sxbl-cell') as HTMLElement;
    expect(cell.style.background).not.toBe('');
    expect(cell.style.border).toContain('1px solid');
  });
  it('skips blocks without a picture', () => {
    const c = render(<BrandListBody settings={{}} blocks={[{ _id: 'x', type: 'logo_item', settings: {} } as unknown as Block]} base={base} wrap={wrap} />).container;
    expect(c.firstChild).toBeNull();
  });
});
