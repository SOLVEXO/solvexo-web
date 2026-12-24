import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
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

const strip = (id: string): Section => ({ _id: id, type: 'marquee', settings: { speed: 'slow', separator: 'icon' }, blocks: [{ _id: id + 'b', type: 'marquee_item', settings: { text: 'Free delivery' } }] }) as unknown as Section;
const bar = { _id: 'bar', type: 'chrome_bar', settings: {}, blocks: [] } as unknown as Section;

function Harness() {
  const [sections, setSections] = useState<Section[]>([strip('a'), bar, strip('b')]);
  return (
    <ToastProvider>
      <PageSectionsEditor sections={sections} onChange={setSections} onPersist={setSections} pageOptions={[]} storeId="S1" supportedSectionTypes={['marquee']} />
    </ToastProvider>
  );
}

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia;
  localStorage.clear();
});
afterEach(cleanup);

describe('header/footer bar marker in the section list', () => {
  it('shows the marker as a row, and only the real sections can be removed', () => {
    render(<Harness />);
    expect(screen.getByText("Your theme's bar")).toBeTruthy();
    // two content strips are removable, the marker is not
    expect(screen.getAllByLabelText('Remove section')).toHaveLength(2);
  });
});
