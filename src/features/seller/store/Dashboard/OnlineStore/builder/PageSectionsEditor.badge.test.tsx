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

const layout: Section = {
  _id: 'L1', type: 'layout_grid', settings: { columns: 2 },
  blocks: [{ _id: 'b1', type: 'layout_item', settings: { kind: 'badge', column: 1, text: "STACK'D WHOLESALE" } }],
};
const newsletter: Section = { _id: 'N1', type: 'newsletter', settings: { heading: 'Join us', eyebrow: 'RESELLER BUNDLES' }, blocks: [] };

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

describe('badge look in the real editor', () => {
  it('a Free Layout Badge item shows the Badge look panel and a ready look fills it', async () => {
    const spy = vi.fn();
    render(<Harness initial={[layout]} spy={spy} />);
    fireEvent.click(await screen.findByText(/Free Layout/i));
    fireEvent.click(await screen.findByText(/Badge: STACK'D WHOLESALE/));
    expect(await screen.findByText(/Badge look \(colour, shape, tilt, icon, text\)/)).toBeTruthy();
    const pick = (await screen.findByText('Ready looks')).querySelector('select') as HTMLSelectElement;
    fireEvent.change(pick, { target: { value: 'sticker' } });
    await waitFor(() => {
      const last = spy.mock.calls.at(-1)![0] as Section[];
      const badge = last[0].blocks![0].settings.badge as Record<string, unknown>;
      expect(badge.bg).toBe('#16A34A');
      expect(badge.tilt).toBe(-3);
      expect(last[0].blocks![0].settings.text).toBe("STACK'D WHOLESALE");
    });
    fireEvent.click(await screen.findByText('Remove badge look'));
    await waitFor(() => {
      const last = spy.mock.calls.at(-1)![0] as Section[];
      expect(last[0].blocks![0].settings.badge).toBeUndefined();
    });
  });

  it('any section has a "Small label look" group that sets and clears eyebrowBadge', async () => {
    const spy = vi.fn();
    render(<Harness initial={[newsletter]} spy={spy} />);
    fireEvent.click(await screen.findByText(/Newsletter/i));
    await screen.findByText(/Badge & small text/);
    if (!screen.queryByText("Ready looks")) fireEvent.click(screen.getByText(/Badge & small text/));
    const pick = (await screen.findByText('Ready looks')).querySelector('select') as HTMLSelectElement;
    fireEvent.change(pick, { target: { value: 'gradient' } });
    await waitFor(() => {
      const last = spy.mock.calls.at(-1)![0] as Section[];
      const badge = last[0].settings.eyebrowBadge as Record<string, unknown>;
      expect(badge.bg).toBe('#7C3AED');
      expect(badge.bgTo).toBe('#EC4899');
      expect(last[0].settings.eyebrow).toBe('RESELLER BUNDLES');
    });
    fireEvent.click(await screen.findByText('Remove badge look'));
    await waitFor(() => {
      const last = spy.mock.calls.at(-1)![0] as Section[];
      expect(last[0].settings.eyebrowBadge).toBeUndefined();
    });
  });
});
