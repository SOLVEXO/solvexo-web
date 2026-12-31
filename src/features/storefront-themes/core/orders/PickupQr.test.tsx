import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { OrderDetail } from '@/api/services/orders';

const toDataURL = vi.hoisted(() => vi.fn(async () => 'data:image/png;base64,x'));
vi.mock('qrcode', () => ({ default: { toDataURL } }));

import { PickupQr } from './PickupQr';
import { PerKg } from '../product/PerKg';

const order = (extra: object) => ({ orderNumber: 'ORD-7', orderStatus: 'processing', fulfillmentMethod: 'pickup', sellerOrders: [{ status: 'processing' }], ...extra }) as unknown as OrderDetail;

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('pickup code and weight price', () => {
  it('encodes SVXO and the order number', async () => {
    render(<PickupQr order={order({})} />);
    expect(await screen.findByRole('img')).toBeTruthy();
    expect(toDataURL).toHaveBeenCalledWith('SVXO:ORD-7', expect.anything());
  });

  it('shows nothing once collected, or for a shipped order', () => {
    const collected = render(<PickupQr order={order({ sellerOrders: [{ status: 'delivered' }] })} />);
    expect(collected.container.innerHTML).toBe('');
    const shipped = render(<PickupQr order={order({ fulfillmentMethod: 'ship' })} />);
    expect(shipped.container.innerHTML).toBe('');
  });

  it('says per kg only for weighed variants', () => {
    expect(render(<PerKg variant={{ soldByWeight: true }} />).container.textContent).toBe('per kg');
    expect(render(<PerKg variant={{}} />).container.textContent).toBe('');
  });
});
