import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { ToastProvider } from '@/contexts/ToastContext';

const order = { id: 'o1', orderNumber: 'ORD-9', type: 'pickup', stage: 'ready', channel: 'online', customerName: 'Sara', customerPhone: '0300', address: null, currency: 'PKR', subtotal: 100, shippingFee: 0, tax: 0, total: 100, isPaid: false, paymentType: 'cod', items: [], notes: null, createdAt: '2026-12-31T10:00:00Z', log: [], shipping: null };
const m = vi.hoisted(() => ({ posStore: { onlineOrders: vi.fn(), setOrderStage: vi.fn(async () => ({})) } }));
vi.mock('@/api/services/posStore', () => ({ posStore: m.posStore }));

import { PosOnlineOrders } from './PosOnlineOrders';
import { nextStages, canCancel } from './posOrders.util';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('online order stages', () => {
  it('move forward only, along the flow of the order type', () => {
    expect(nextStages('pickup', 'new')).toEqual(['preparing', 'ready', 'handed_over']);
    expect(nextStages('ship', 'out_for_delivery')).toEqual(['delivered']);
    expect(nextStages('pickup', 'cancelled')).toEqual([]);
    expect(canCancel('handed_over')).toBe(false);
  });

  it('handing over an unpaid order sends how the money was collected', async () => {
    m.posStore.onlineOrders.mockResolvedValue({ orders: [order], truncated: false });
    render(<ToastProvider><PosOnlineOrders storeId="s1" courier /></ToastProvider>, { wrapper: MemoryRouter });
    fireEvent.click((await screen.findAllByText('ORD-9'))[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark handed over' }));
    expect(m.posStore.setOrderStage).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(m.posStore.setOrderStage).toHaveBeenCalledWith('s1', 'o1', expect.objectContaining({ stage: 'handed_over', collect: { method: 'cash' } })));
  });
});
