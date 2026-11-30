import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({ apiGetProfile: vi.fn(), apiEditProfile: vi.fn() }));
vi.mock('@/api/services/auth', async (orig) => ({
  ...(await orig<typeof import('@/api/services/auth')>()),
  ...api,
  TokenStorage: { isLoggedIn: () => true },
}));

import { useGetProfile, invalidateProfileCache } from './useGetProfile';
import { useEditProfile } from './useEditProfile';

afterEach(() => { invalidateProfileCache(); vi.clearAllMocks(); });

describe('saving the profile', () => {
  it('shows the saved phone and address the next time the profile is read', async () => {
    api.apiGetProfile.mockResolvedValue({ data: { _id: 's1', name: 'Atiq', phone: '', address: '', reauthMethods: ['password'] } });
    api.apiEditProfile.mockResolvedValue({ data: { _id: 's1', name: 'Atiq', phone: '+92 300 1234567', address: 'Office 208, Karachi' } });
    const first = renderHook(() => useGetProfile());
    await waitFor(() => expect(first.result.current.profile?.phone).toBe(''));
    first.unmount();

    const edit = renderHook(() => useEditProfile());
    await act(async () => { await edit.result.current.execute({ phone: '+92 300 1234567', address: 'Office 208, Karachi' }); });

    // Opening the page again reads the cache (no second fetch): it must hold the saved values.
    const again = renderHook(() => useGetProfile());
    expect(again.result.current.profile).toMatchObject({ phone: '+92 300 1234567', address: 'Office 208, Karachi', reauthMethods: ['password'] });
    expect(api.apiGetProfile).toHaveBeenCalledTimes(1);
  });
});
