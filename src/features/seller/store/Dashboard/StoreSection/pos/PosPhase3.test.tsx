import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { ToastProvider } from '@/contexts/ToastContext';

const m = vi.hoisted(() => ({
  posStore: {
    homeGrid: vi.fn(async () => ({ tiles: [{ id: 't1', type: 'action', refId: 'hold', label: null, color: null }], registers: {} })),
    saveHomeGrid: vi.fn(async () => ({})),
    homeGridSuggestions: vi.fn(async () => ({ items: [] })),
  },
}));
vi.mock('@/api/services/posStore', () => ({ posStore: m.posStore }));
vi.mock('@/api/services/posWeb', async (orig) => ({ ...(await orig<typeof import('@/api/services/posWeb')>()), posWeb: { registers: vi.fn(async () => []) } }));
vi.mock('@/hooks/store/useStoreCategoryTree', () => ({ useStoreCategoryTree: () => ({ tree: [] }) }));
vi.mock('@/features/seller/store/Dashboard/OnlineStore/builder/EntityPickerModal', () => ({ EntityPickerModal: () => null }));

import { PosHomeGridEditor } from './PosHomeGridEditor';
import { buildPos, promoError, promoForm } from '../../Manage/posPromotion.util';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('till offers', () => {
  it('a plain discount sends no till rules', () => {
    expect(buildPos(promoForm())).toBeNull();
  });
  it('steps, bundles and hours are always till-only', () => {
    expect(buildPos({ ...promoForm(), kind: 'quantity_tier' })).toMatchObject({ onlyPos: true, tiers: [{ minQty: 3, percent: 10 }] });
    expect(buildPos({ ...promoForm(), kind: 'time_window', fromTime: '17:00', toTime: '21:00', days: [1] })).toMatchObject({ onlyPos: true, days: [1], fromTime: '17:00' });
  });
  it('refuses incomplete rules', () => {
    expect(promoError({ ...promoForm(), kind: 'bundle_price' })).toMatch(/bundle/i);
    expect(promoError({ ...promoForm(), kind: 'time_window' })).toMatch(/time/i);
  });
});

describe('sell screen editor', () => {
  it('adds an action tile and saves the whole grid after confirming', async () => {
    render(<ToastProvider><PosHomeGridEditor storeId="s1" /></ToastProvider>, { wrapper: MemoryRouter });
    fireEvent.click(await screen.findByRole('button', { name: 'Add "Discount"' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save sell screen' }));
    expect(m.posStore.saveHomeGrid).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
    await waitFor(() => expect(m.posStore.saveHomeGrid).toHaveBeenCalledWith('s1', {
      tiles: [{ id: 't1', type: 'action', refId: 'hold', label: null, color: null }, { type: 'action', refId: 'discount', label: null, color: null }], registers: {},
    }));
  });
});
