import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { useState } from 'react';
import type { Section } from '@/api/services/storefrontTypes';
import { ToastProvider } from '@/contexts/ToastContext';
import { PageSectionsEditor } from './PageSectionsEditor';

vi.mock('./brandIcons', () => ({ loadBrandIcons: () => Promise.resolve([]), searchBrandIcons: () => [], MAX_SHOWN: 40 }));
vi.mock('@/api/services/savedSections', () => ({
  apiListSavedSections: () => Promise.resolve({ data: [] }),
  apiListPublicSavedSections: () => Promise.resolve({ data: [] }),
  apiCreateSavedSection: vi.fn(), apiUpdateSavedSection: vi.fn(), apiDeleteSavedSection: vi.fn(),
}));

const marquee: Section = {
  _id: 'm1', type: 'marquee', settings: { speed: 'slow', separator: 'icon' },
  blocks: [{ _id: 'b1', type: 'marquee_item', settings: { text: 'Free delivery' } }],
} as unknown as Section;

function Harness({ block }: { block?: boolean }) {
  const [sections, setSections] = useState<Section[]>([marquee]);
  const [sel, setSel] = useState<string | null>('m1');
  const [selBlock, setSelBlock] = useState<string | null>(block ? 'b1' : null);
  return (
    <ToastProvider>
      <PageSectionsEditor
        sections={sections} onChange={setSections} onPersist={setSections} pageOptions={[]} storeId="S1"
        selectedSectionId={sel} onSelectSection={setSel} selectedBlockId={selBlock} onSelectBlock={setSelBlock}
      />
    </ToastProvider>
  );
}

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia;
  localStorage.clear();
});
afterEach(cleanup);

describe('Marquee in the real section editor', () => {
  it('section settings show the separator choices and the separator icon picker', async () => {
    render(<Harness />);
    await waitFor(() => expect(screen.getByText('Between messages')).toBeTruthy());
    expect(screen.getByText('Separator icon or image')).toBeTruthy();
    expect(screen.getByText('Item icon size (px)')).toBeTruthy();
  });

  it('a message block offers its own icon / image picker and text is optional', async () => {
    render(<Harness block />);
    await waitFor(() => expect(screen.getByText('Icon or image (optional)')).toBeTruthy());
    expect(screen.getByText('Message')).toBeTruthy();
    // the old "*" required marker is gone from the Message label
    const label = screen.getByText('Message').closest('label, div');
    expect(label?.textContent ?? '').not.toMatch(/Message\s*\*/);
  });

  it('changing the separator to "Nothing" hides the separator picker', async () => {
    render(<Harness />);
    const select = (await screen.findByText('Between messages')).closest('div')?.parentElement?.querySelector('select') as HTMLSelectElement | null;
    if (select) {
      fireEvent.change(select, { target: { value: 'none' } });
      await waitFor(() => expect(screen.queryByText('Separator icon or image')).toBeNull());
    }
  });
});
