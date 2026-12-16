import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { useState } from 'react';
import type { Section } from '@/api/services/storefrontTypes';
import { ToastProvider } from '@/contexts/ToastContext';
import { PageSectionsEditor } from './PageSectionsEditor';

vi.mock('./brandIcons', () => ({ loadBrandIcons: () => Promise.resolve([]) }));
vi.mock('@/api/services/savedSections', () => ({
  apiListSavedSections: () => Promise.resolve({ data: [] }),
  apiListPublicSavedSections: () => Promise.resolve({ data: [] }),
  apiCreateSavedSection: vi.fn(), apiUpdateSavedSection: vi.fn(), apiDeleteSavedSection: vi.fn(),
}));

const poster: Section = {
  _id: 'P1', type: 'spotlight_product',
  settings: { heading: 'Bestseller', productIds: [], cardTilt: -1.5, stickerText: 'No.1' },
  blocks: [{ _id: 't1', type: 'spotlight_tile', settings: { value: 'Grade A', label: 'ready to resell', bg: '#22C55E', color: '#111111' } }],
};

function Harness({ spy }: { spy: (s: Section[]) => void }) {
  const [sections, setSections] = useState<Section[]>([poster]);
  return (
    <ToastProvider>
      <PageSectionsEditor sections={sections} onChange={next => { setSections(next); spy(next); }} onPersist={next => setSections(next)} pageOptions={[]} storeId="S1" />
    </ToastProvider>
  );
}

beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia;
  localStorage.clear();
});
afterEach(cleanup);

describe('Poster Product in the real editor', () => {
  it('shows its settings and fact tiles, and edits reach the saved section', async () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    fireEvent.click(await screen.findByText(/Poster Product/i));
    expect(await screen.findByText(/Photo card tilt/)).toBeTruthy();
    expect(screen.getByText(/Sticker text \(centre\)/)).toBeTruthy();
    expect(screen.getByText(/Fact tile columns/)).toBeTruthy();
    const tilt = screen.getByText(/Photo card tilt/).closest('div')!.querySelector('input[type="number"]') as HTMLInputElement;
    fireEvent.change(tilt, { target: { value: '-4' } });
    await waitFor(() => {
      const last = spy.mock.calls.at(-1)![0] as Section[];
      expect(last[0].settings.cardTilt).toBe(-4);
    });
    // the tile list shows the tile; opening it shows its fields
    fireEvent.click(await screen.findByText(/ready to resell/));
    expect(await screen.findByText('Big text')).toBeTruthy();
    expect(screen.getByText('Tile colour')).toBeTruthy();
  });
});
