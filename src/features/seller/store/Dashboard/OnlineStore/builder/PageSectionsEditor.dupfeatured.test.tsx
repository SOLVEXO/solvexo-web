import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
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

const featured: Section = { _id: 'a1', type: 'featured_products', settings: { heading: 'Top_Selling Categorie', source: 'pinned', productIds: ['p1', 'p2', 'p3'] }, blocks: [] };

function Harness({ initial, spy }: { initial: Section[]; spy: (s: Section[]) => void }) {
  const [sections, setSections] = useState(initial);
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

describe('duplicate Featured Products then edit the copy', () => {
  it('heading edit in the copy does not change the original', async () => {
    const spy = vi.fn();
    render(<Harness initial={[featured]} spy={spy} />);
    fireEvent.click((await screen.findAllByLabelText('More section actions'))[0]);
    fireEvent.click(within(await screen.findByRole('menu')).getByText(/Duplicate section/));
    let last = spy.mock.calls.at(-1)![0] as Section[];
    expect(last).toHaveLength(2);
    // open the SECOND card and edit its heading through the real form
    const titles = screen.getAllByText('Featured Products', { exact: false });
    fireEvent.click(titles[titles.length - 1]);
    const inputs = await screen.findAllByDisplayValue('Top_Selling Categorie');
    fireEvent.change(inputs[inputs.length - 1], { target: { value: 'CHANGED' } });
    await waitFor(() => {
      last = spy.mock.calls.at(-1)![0] as Section[];
      expect(last[1].settings.heading).toBe('CHANGED');
    });
    expect(last[0].settings.heading).toBe('Top_Selling Categorie');
    expect(last[0].settings.productIds).toEqual(['p1', 'p2', 'p3']);
    expect(last[1].settings.productIds).not.toBe(last[0].settings.productIds);
  });
});
