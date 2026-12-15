import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { Section } from '@/api/services/storefrontTypes';
import { ToastProvider } from '@/contexts/ToastContext';
import { ToastContainer } from '@/components/comman/ui/ToastContainer';
import { resetStoreSectionDefsCache } from '@/features/storefront-themes/storeSections/useStoreSectionDefs';
import { PageSectionsEditor } from './PageSectionsEditor';

vi.mock('@/api/services/storeSectionDefs', () => ({ apiListPublicStoreSectionDefs: () => Promise.resolve({ data: [] }) }));
vi.mock('@/api/services/savedSections', () => ({
  apiListSavedSections: () => Promise.resolve({ data: [] }),
  apiListPublicSavedSections: () => Promise.resolve({ data: [] }),
  apiCreateSavedSection: vi.fn(), apiUpdateSavedSection: vi.fn(), apiDeleteSavedSection: vi.fn(),
}));

let latest: Section[] = [];
function Harness() {
  const [sections, setSections] = useState<Section[]>([]);
  latest = sections;
  return (
    <MemoryRouter initialEntries={['/store/S1/online-store/customize']}>
      <ToastProvider><ToastContainer />
        <Routes>
          <Route path="/store/:storeId/*" element={<PageSectionsEditor sections={sections} onChange={setSections} onPersist={setSections} pageOptions={[]} storeId="S1" />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia;
  localStorage.clear();
  resetStoreSectionDefsCache();
});
afterEach(cleanup);

describe('Add section: undo toast', () => {
  it('shows an undo toast after adding, and clicking it removes exactly that section', async () => {
    render(<Harness />);
    fireEvent.click(await screen.findByText('Add Your First Section'));
    fireEvent.click(await screen.findByRole('tab', { name: 'All section types' }));
    fireEvent.click(await screen.findByText('Common questions'));
    await waitFor(() => expect(latest).toHaveLength(1));
    expect(latest[0].type).toBe('faq');
    fireEvent.click(await screen.findByText('Section added. Click here to undo.'));
    await waitFor(() => expect(latest).toHaveLength(0));
  });
});
