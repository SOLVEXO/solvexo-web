import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const logout = vi.fn();
const error = vi.fn();
let fail = false;
const calls: number[] = [];
vi.mock('./useLogout', () => ({ useLogout: () => logout }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ error, success: vi.fn() }) }));
vi.mock('@/api/services/auth', () => ({ apiLogoutAll: () => { calls.push(1); return fail ? Promise.reject(new Error('down')) : Promise.resolve({}); } }));

import { useLogoutAll } from './useLogoutAll';

describe('useLogoutAll', () => {
  beforeEach(() => { fail = false; calls.length = 0; logout.mockClear(); error.mockClear(); });

  it('asks for a second press before ending the sessions', async () => {
    const { result } = renderHook(() => useLogoutAll());
    await act(() => result.current.press());
    expect(calls).toHaveLength(0);
    expect(result.current.armed).toBe(true);
    await act(() => result.current.press('/login'));
    expect(calls).toHaveLength(1);
    expect(logout).toHaveBeenCalledWith('/login');
  });

  it('keeps the session when the server call fails', async () => {
    fail = true;
    const { result } = renderHook(() => useLogoutAll());
    await act(() => result.current.press());
    await act(() => result.current.press());
    expect(logout).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
    expect(result.current.armed).toBe(false);
  });
});
