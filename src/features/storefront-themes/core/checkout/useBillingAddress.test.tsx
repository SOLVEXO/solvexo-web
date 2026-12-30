import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sent: unknown[] = [];
let fail = false;
vi.mock('@/api/services/checkout', () => ({ apiSetBillingAddress: (_id: string, a: unknown) => { sent.push(a); return fail ? Promise.reject(new Error('x')) : Promise.resolve({}); } }));

import { useBillingAddress } from './useBillingAddress';

const fill = (r: { current: ReturnType<typeof useBillingAddress> }) => act(() => {
  r.current.set('recipientName', 'Ali'); r.current.set('addressLine1', '1 Mall Road'); r.current.set('city', 'Lahore'); r.current.set('country', 'Pakistan');
});

describe('useBillingAddress', () => {
  beforeEach(() => { sent.length = 0; fail = false; });

  it('blocks payment until a different address is saved', async () => {
    const { result } = renderHook(() => useBillingAddress({ _id: 'c1' }));
    expect(result.current.blocker).toBeNull();
    act(() => result.current.setDifferent(true));
    expect(result.current.blocker).not.toBeNull();
    await act(() => result.current.save());
    expect(sent).toHaveLength(0);
    fill(result);
    await act(() => result.current.save());
    expect(result.current.blocker).toBeNull();
    expect(result.current.saved).toBe(true);
    act(() => result.current.set('city', 'Karachi'));
    expect(result.current.blocker).not.toBeNull();
  });

  it('going back to "same as shipping" clears it on the server', async () => {
    const { result } = renderHook(() => useBillingAddress({ _id: 'c1', billingAddress: { recipientName: 'A', phoneNumber: '', addressLine1: 'x', addressLine2: null, city: 'y', state: '', zipCode: '', country: 'Pakistan' } }));
    expect(result.current.different).toBe(true);
    expect(result.current.blocker).toBeNull();
    await act(async () => result.current.setDifferent(false));
    expect(sent).toEqual([null]);
    expect(result.current.blocker).toBeNull();
  });

  it('a failed save keeps payment blocked', async () => {
    fail = true;
    const { result } = renderHook(() => useBillingAddress({ _id: 'c1' }));
    act(() => result.current.setDifferent(true));
    fill(result);
    await act(() => result.current.save());
    expect(result.current.state).toBe('error');
    expect(result.current.blocker).not.toBeNull();
  });
});
