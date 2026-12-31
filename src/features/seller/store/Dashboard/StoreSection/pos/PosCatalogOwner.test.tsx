import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/contexts/ToastContext';

const m = vi.hoisted(() => ({
  posStore: {
    bulkBarcodes: vi.fn(),
    scale: vi.fn(async () => ({ isDefault: true, collisions: [{ variantId: 'v1', productId: 'p1', sku: 'APL', barcode: '2200001000001' }], rules: [{ prefix: '22', mode: 'weight', itemDigits: 5, valueDigits: 5, innerCheck: false, weightUnitGrams: 1, priceDecimals: 2 }] })),
    saveScale: vi.fn(async () => ({})),
  },
}));
vi.mock('@/api/services/posStore', () => ({ posStore: m.posStore }));

import { PosBarcodes } from './PosBarcodes';
import { PosScale } from './PosScale';
import { scaleRulesError } from './posScale.util';
import { labelError } from './posLabels.util';

const wrap = (ui: ReactNode) => render(<ToastProvider>{ui}</ToastProvider>, { wrapper: MemoryRouter });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const rule = { prefix: '22', mode: 'weight' as const, itemDigits: 5, valueDigits: 5, innerCheck: false, weightUnitGrams: 1, priceDecimals: 2 };

describe('scale and label rules match the server', () => {
  it('a rule must add up to 13 digits and prefixes are unique', () => {
    expect(scaleRulesError([rule])).toBe('');
    expect(scaleRulesError([{ ...rule, innerCheck: true }])).toMatch(/13/);
    expect(scaleRulesError([rule, rule])).toMatch(/same prefix/);
  });
  it('label sizes stay in range', () => {
    expect(labelError([], [{ name: 'A', widthMm: 50, heightMm: 30, gapMm: 2 }])).toBe('');
    expect(labelError([], [{ name: 'A', widthMm: 200, heightMm: 30, gapMm: 2 }])).toMatch(/width/);
  });
});

describe('bulk barcodes', () => {
  it('counts first, then sends that count only after confirming; a changed count is shown again', async () => {
    m.posStore.bulkBarcodes
      .mockResolvedValueOnce({ dryRun: true, count: 3, willProcess: 3, remainingAfter: 0 })
      .mockRejectedValueOnce(Object.assign(new Error('The number changed'), { apiCode: 'COUNT_CHANGED' }))
      .mockResolvedValueOnce({ dryRun: true, count: 4, willProcess: 4, remainingAfter: 0 });
    wrap(<PosBarcodes storeId="s1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Count items without a barcode' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create 3 barcodes' }));
    expect(m.posStore.bulkBarcodes).toHaveBeenCalledTimes(1);
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await waitFor(() => expect(m.posStore.bulkBarcodes).toHaveBeenNthCalledWith(2, 's1', { dryRun: false, expectedCount: 3 }));
    expect(await screen.findByText(/4 items have no barcode/)).toBeTruthy();
  });
});

describe('weighing scale', () => {
  it('lists clashing barcodes and saves after confirming', async () => {
    wrap(<PosScale storeId="s1" />);
    expect(await screen.findByText('2200001000001')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save rules' }));
    expect(m.posStore.saveScale).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
    await waitFor(() => expect(m.posStore.saveScale).toHaveBeenCalledWith('s1', [rule]));
  });
});
