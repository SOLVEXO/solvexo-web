import { useState } from 'react';
import { apiEditProfile, type EditProfilePayload, type ProfileData } from '@/api/services/auth';
import { updateProfileCache } from './useGetProfile';

export function useEditProfile() {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [success, setSuccess] = useState(false);

  async function execute(payload: EditProfilePayload): Promise<ProfileData | null> {
    setError('');
    setSuccess(false);
    setLoading(true);
    try {
      const res = await apiEditProfile(payload);
      // Without this the shared profile cache keeps the pre-save copy, and
      // the form refills from it next time it opens: the save looks lost.
      if (res.data) updateProfileCache(res.data);
      setSuccess(true);
      return res.data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { execute, loading, error, success };
}
