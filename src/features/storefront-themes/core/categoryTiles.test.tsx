import { describe, it, expect } from 'vitest';
import { buildCategoryTiles } from './categoryTiles';
import { compactTiles } from '@/features/seller/store/Dashboard/OnlineStore/builder/CategoryTilesField';
import type { CategoryNode } from '@/api/services/categories';

const cat = (id: string, name: string, image = ''): CategoryNode => ({ _id: id, name, slug: name.toLowerCase(), image, children: [] } as unknown as CategoryNode);
const all = [cat('a', 'Caps', 'caps.jpg'), cat('b', 'Shoes', 'shoes.jpg'), cat('c', 'Bags')];
const resolve = (l: { linkType?: string; url?: string }) => (l.linkType === 'external' ? { href: l.url, newTab: true } : l.linkType === 'page' ? { to: '/pages/sale' } : null);

describe('buildCategoryTiles', () => {
  it('shows the picked categories in the picked order, untouched when no overrides', () => {
    const t = buildCategoryTiles({ categoryIds: ['b', 'a'] }, all, [], resolve);
    expect(t.map(x => x._id)).toEqual(['b', 'a']);
    expect(t[0].titleOverride).toBeUndefined();
    expect(t[0].to).toBeUndefined();
  });
  it('falls back to the given categories when nothing is picked', () => {
    expect(buildCategoryTiles({}, all, [all[2]], resolve).map(x => x._id)).toEqual(['c']);
  });
  it('applies the seller\'s own title, photo and link to that card only', () => {
    const t = buildCategoryTiles({
      categoryIds: ['a', 'b'],
      tiles: [{ categoryId: 'a', title: ' Hats ', imageUrl: 'https://x/hat.jpg', link: { linkType: 'external', url: 'https://shop.example/sale' } }],
    }, all, [], resolve);
    expect(t[0]).toMatchObject({ titleOverride: 'Hats', image: 'https://x/hat.jpg', href: 'https://shop.example/sale', newTab: true });
    expect(t[1].image).toBe('shoes.jpg');
    expect(t[1].href).toBeUndefined();
  });
  it('a link the store cannot resolve leaves the category page; a deleted category is skipped', () => {
    const t = buildCategoryTiles({ categoryIds: ['a', 'gone'], tiles: [{ categoryId: 'a', link: { linkType: 'nothing' } }] }, all, [], resolve);
    expect(t).toHaveLength(1);
    expect(t[0].to).toBeUndefined();
  });
  it('internal links use `to`', () => {
    expect(buildCategoryTiles({ categoryIds: ['a'], tiles: [{ categoryId: 'a', link: { linkType: 'page' } }] }, all, [], resolve)[0].to).toBe('/pages/sale');
  });
});

describe('compactTiles', () => {
  it('drops cards the seller did not change', () => {
    expect(compactTiles([{ categoryId: 'a' }, { categoryId: 'b', title: '  ' }, { categoryId: 'c', title: 'Bags!' }])).toEqual([{ categoryId: 'c', title: 'Bags!', imageUrl: undefined }]);
  });
});
