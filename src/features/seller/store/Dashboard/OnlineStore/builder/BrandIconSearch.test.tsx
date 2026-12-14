import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrandIconSearch } from './BrandIconSearch';
import { loadBrandIcons, searchBrandIcons, type BrandIcon } from './brandIcons';
import { isSafeIconPath } from '@/features/storefront/chrome/iconPath';

const mk = (slug: string, title = slug): BrandIcon => ({ slug, title, path: 'M0 0h24v24H0z' });
afterEach(cleanup);
const LIB = [mk('instagram', 'Instagram'), mk('snapchat', 'Snapchat'), mk('telegram', 'Telegram'), mk('xing', 'XING'), mk('zoom', 'Zoom')];

describe('searchBrandIcons', () => {
  it('shows the popular list before anything is typed (only those that exist)', () => {
    expect(searchBrandIcons(LIB, '').map(i => i.slug)).toEqual(['instagram', 'snapchat', 'telegram', 'zoom']);
  });
  it('matches title or slug, case-insensitively, every word', () => {
    expect(searchBrandIcons(LIB, 'SNAP').map(i => i.slug)).toEqual(['snapchat']);
    expect(searchBrandIcons(LIB, 'tele gram').map(i => i.slug)).toEqual(['telegram']);
    expect(searchBrandIcons(LIB, 'nothing-like-this')).toEqual([]);
  });
  it('lists names that start with the query first', () => {
    const lib = [mk('xtwitter', 'Not X'), mk('x', 'X')];
    expect(searchBrandIcons(lib, 'x').map(i => i.slug)[0]).toBe('x');
  });
});

describe('the real brand-icon library', () => {
  it('loads thousands of icons, each with a safe path and a short slug the API accepts', async () => {
    const all = await loadBrandIcons();
    expect(all.length).toBeGreaterThan(2000);
    expect(all.every(i => isSafeIconPath(i.path) && /^[a-z0-9-]{1,32}$/.test(i.slug))).toBe(true);
    for (const wanted of ['snapchat', 'telegram', 'behance', 'discord', 'pinterest', 'github']) {
      expect(all.some(i => i.slug === wanted)).toBe(true);
    }
  }, 30000);
});

describe('BrandIconSearch', () => {
  it('searches the library and hands back the picked icon\'s name and path', async () => {
    const onPick = vi.fn();
    render(<BrandIconSearch onPick={onPick} />);
    const box = screen.getByLabelText('Search brand icons');
    fireEvent.change(box, { target: { value: 'snapchat' } });
    const btn = await screen.findByRole('option', { name: 'Snapchat' }, { timeout: 30000 });
    fireEvent.click(btn);
    await waitFor(() => expect(onPick).toHaveBeenCalledTimes(1));
    const picked = onPick.mock.calls[0][0];
    expect(picked.icon).toBe('snapchat');
    expect(isSafeIconPath(picked.iconPath)).toBe(true);
    expect(picked.title).toBe('Snapchat');
  }, 40000);

  it('says so when nothing matches', async () => {
    render(<BrandIconSearch onPick={() => {}} />);
    fireEvent.change(screen.getByLabelText('Search brand icons'), { target: { value: 'zzzzqqqq' } });
    expect(await screen.findByText(/No icon matches/, {}, { timeout: 30000 })).toBeTruthy();
  }, 40000);
});
