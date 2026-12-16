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

const sec: Section = { _id: 'F1', type: 'rich_text', settings: { heading: 'Hello' }, blocks: [] };

function Harness({ spy }: { spy: (s: Section[]) => void }) {
  const [sections, setSections] = useState<Section[]>([sec]);
  return (
    <ToastProvider>
      <PageSectionsEditor sections={sections} onChange={next => { setSections(next); spy(next); }} onPersist={next => setSections(next)} pageOptions={[]} storeId="S1" />
    </ToastProvider>
  );
}

beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as never;
  localStorage.clear();
});
afterEach(cleanup);

describe('Heading style and Cards look in the real editor', () => {
  it('both groups are on every section and their edits reach the saved settings', async () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    fireEvent.click(await screen.findByText(/rich text/i));
    // Cards look: pick a ready look
    fireEvent.click(await screen.findByText(/Cards look \(/));
    const sel = (await screen.findByText('Ready looks')).closest('label')!.querySelector('select') as HTMLSelectElement;
    fireEvent.change(sel, { target: { value: 'brutal' } });
    await waitFor(() => {
      const last = spy.mock.calls.at(-1)![0] as Section[];
      expect(last[0].settings.cardLook).toMatchObject({ borderWidth: 2, hover: 'lift', shadowX: 6 });
    });
    // Heading style opens the same text panel
    fireEvent.click(screen.getByText(/Heading style \(/));
    expect(await screen.findAllByText(/Size/i)).toBeTruthy();
    // reset removes the key
    fireEvent.click(screen.getByText('Reset cards look'));
    await waitFor(() => {
      const last = spy.mock.calls.at(-1)![0] as Section[];
      expect(last[0].settings.cardLook).toBeUndefined();
    });
  });
});
